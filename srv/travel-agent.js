import cds from "@sap/cds";
import { Command, INTERRUPT, isInterrupted } from "@langchain/langgraph";
import { searchAirports, searchFlights } from "./agents/travel-agent/tools.js";

import { getAgent } from "./agents/travel-agent/agent.js";

const LOG = cds.log("travel-agent");

export class TravelAgentService extends cds.ApplicationService {
  async init() {
    this.on("invoke", async (req) => {
      const { message } = req.data;

      // Stable thread_id per conversation: CAP reuses the caller's
      // x-correlation-id header (if sent) as cds.context.id, so sending the
      // same header on every call in a conversation keeps it on one thread.
      const config = {
        configurable: {
          thread_id: cds.context?.id,
        },
      };

      const travelAgent = await getAgent();

      // Check whether this thread is currently paused waiting for a HITL
      // decision (e.g. create_travel_booking is pending approval). If so,
      // the incoming message is treated as the human's decision, not as a
      // new user request.
      const state = await travelAgent.graph.getState(config);

      let result;
      if (state.tasks.length > 0) {
        const decision = message.toLowerCase().includes("approve")
          ? "approve"
          : message.toLowerCase().includes("reject")
            ? "reject"
            : message;

        LOG.info(`Resuming thread ${config.configurable.thread_id} with decision: ${decision}`);

        result = await travelAgent.invoke(
          new Command({
            resume: { decisions: [{ type: decision }] },
          }),
          config,
        );
      } else {
        const agentInputs = {
          messages: [{ role: "user", content: message }],
        };

        result = await travelAgent.invoke(agentInputs, config);
      }

      for (const m of result.messages) {
        console.log(`${m._getType()}: ${m.content}`);
      }

      if (isInterrupted(result)) {
        const requests = [];
        for (const i of result[INTERRUPT]) {
          for (const actionRequest of i.value.actionRequests) {
            requests.push(actionRequest.description);
          }
        }

        // Include the agent's own itinerary summary (its last text message
        // before the tool call was intercepted) alongside the static
        // approval-required description, so the caller actually sees what
        // they're being asked to approve.
        const lastAiText = [...result.messages]
          .reverse()
          .find((m) => m._getType() === "ai" && m.content)?.content;

        const parts = [lastAiText, ...requests].filter(Boolean);

        return req.reply(parts.join("\n\n"));
      }

      return req.reply(result.messages[result.messages.length - 1].content);
    });

    const TravelService = await cds.connect.to("TravelService");

    /** Helper function to get today's date in YYYY-MM-DD format. */
    const today = () => new Date().toISOString().slice(0, 10);

    this.on("createTravelBooking", async (req) => {
      let { Bookings } = req.data;
      let BeginDate = Bookings?.at(0)?.FlightDate || today();
      let EndDate = Bookings?.at(-1)?.FlightDate || today();
      let [{ ID }] = await TravelService.create("Travels", {
        Description: req.data.Description,
        CustomerID: req.data.CustomerID,
        Bookings: Bookings.map((b, i) => ({
          Flight_ID: b.FlightID,
          Pos: i + 1,
        })),
      });
      return { ID };
    });

    this.on("testSearchAirports", async (req) => {
      const result = await searchAirports.invoke({
        search: req.data.search,
      });

      return result;
    });

    this.on("testSearchFlights", async (req) => {
      const result = await searchFlights.invoke({
        originAirportId: req.data.originAirportId,
        destinationAirportId: req.data.destinationAirportId,
      });

      return result;
    });
    return super.init();
  }
}