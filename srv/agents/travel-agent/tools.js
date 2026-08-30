import cds from "@sap/cds";
import { tool } from "langchain";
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
        `contains(tolower(city), '${value}')`
      );
    }

    const res = await srv.run(query);

    LOG.info(
      `Retrieved ${res.length} airport(s) for search: ${search}`
    );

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
        .describe(
          "Airport code, airport name, or city to search for"
        ),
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
      `Retrieved ${res.length} flight(s) from ${originAirportId} to ${destinationAirportId}`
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

export { searchAirports, searchFlights };