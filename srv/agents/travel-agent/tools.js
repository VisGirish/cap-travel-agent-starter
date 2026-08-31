import cds from "@sap/cds";
import { tool } from "langchain";
import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import { z } from "zod";

const LOG = cds.log("travel-agent");

const searchAirports = tool(
  // Runtime aspect
  async ({ search }) => {
    const srv = await cds.connect.to("TravelService");

    const query = SELECT.from("Airports");

    if (search) {
      const value = search.toLowerCase();

      query.where(
        `contains(tolower(ID), '${value}') or ` +
          `contains(tolower(name), '${value}') or ` +
          `contains(tolower(city), '${value}')`,
      );
    }

    const res = await srv.run(query);

    LOG.info(`Retrieved ${res.length} airport(s) for search: ${search}`);

    return JSON.stringify(res);
  },

  // Design-time aspect
  {
    name: "search_airports",
    description:
      "Searches for airports by airport code, airport name, or city.",
    schema: z.object({
      search: z
        .string()
        .describe("Airport code, airport name, or city to search for"),
    }),
  },
);
const searchFlights = tool(
  // Runtime aspect
  async ({ originAirportId, destinationAirportId }) => {
    const srv = await cds.connect.to("TravelService");

    const query = SELECT.from("Flights");

    query.where({
      origin_ID: originAirportId,
      destination_ID: destinationAirportId,
    });

    const res = await srv.run(query);

    LOG.info(
      `Retrieved ${res.length} flight(s) from ${originAirportId} to ${destinationAirportId}`,
    );

    return JSON.stringify(res);
  },

  // Design-time aspect
  {
    name: "search_flights",
    description:
      "Searches for flights between two airports using their airport IDs.",
    schema: z.object({
      originAirportId: z
        .string()
        .describe("Origin airport ID, for example SFO"),

      destinationAirportId: z
        .string()
        .describe("Destination airport ID, for example FRA"),
    }),
  },
);
const createTravelBooking = tool(
  // Runtime aspect
  async ({ description, customerId, bookings }) => {
    const srv = await cds.connect.to("TravelAgentService");

    const result = await srv.send({
      event: "createTravelBooking",
      data: {
        Description: description,
        CustomerID: customerId,
        Bookings: bookings,
      },
    });

    LOG.info(`Created travel booking for customer ${customerId}`);

    return JSON.stringify(result);
  },

  // Design-time aspect
  {
    name: "create_travel_booking",

    description:
      "Creates a confirmed travel booking for a customer using one or more selected flights. Use only after the user has explicitly approved the complete itinerary.",

    schema: z.object({
      description: z.string().describe("Description of the trip"),

      customerId: z
        .string()
        .describe(
          "SAP Business Partner Customer ID. Must be resolved using Customer MCP.",
        ),

      bookings: z
        .array(
          z.object({
            FlightID: z.string().describe("Flight ID"),

            FlightDate: z.string().describe("Flight date in YYYY-MM-DD format"),
          }),
        )
        .min(1)
        .describe("One or more confirmed flight bookings"),
    }),
  },
);
const getMcpTools = async () => {
  const mcpClient = new MultiServerMCPClient({
    mcpServers: {
      "customer-mcp": {
        url: "http://localhost:4005/mcp/customer",
      },
    },
  });

  return await mcpClient.getTools(["customer-mcp"]);
};

export const getTools = async () => {
  const mcpTools = await getMcpTools();

  return [searchAirports, searchFlights, createTravelBooking, ...mcpTools];
};
export { searchAirports, searchFlights };
