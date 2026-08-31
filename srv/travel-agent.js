import cds from "@sap/cds";
// import { searchAirports, searchFlights } from "./agents/travel-agent/tools.js";
import { searchAirports, searchFlights } from "./agents/travel-agent/tools.js";

import { getAgent } from "./agents/travel-agent/agent.js";

export class TravelAgentService extends cds.ApplicationService {
  async init() {
    this.on("invoke", async (req) => {
      const { message } = req.data;

      const agentInputs = {
        messages: [{ role: "user", content: message }],
      };

      const travelAgent = await getAgent();
      const result = await travelAgent.invoke(agentInputs, {
        configurable: {
          thread_id: req.headers["x-correlation-id"] || cds.utils.uuid(),
        },
      });

      console.log(result.messages[result.messages.length - 1].content);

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
