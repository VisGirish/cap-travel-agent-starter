import { MemorySaver, InMemoryStore } from "@langchain/langgraph";
import { OrchestrationClient } from "@sap-ai-sdk/langchain";
import { context, createAgent } from "langchain";
import { getA2aServerUrl } from "../../a2a/a2a-utils.js";
import { getTools } from "./tools.js";
import { ChatOpenRouter } from "@langchain/openrouter";
import { getMiddlewares } from "./middlewares.js";

const checkpointer = new MemorySaver(); // short-term memory
const store = new InMemoryStore(); // long-term memory

// const model = new ChatOpenRouter({
//   model: "nvidia/nemotron-3-ultra-550b-a55b:free",
// });

const model = new OrchestrationClient({
  promptTemplating: {
    model: {
      name: "gpt-5.4",
    },
  },
});

export const getAgent = async () => {
  return createAgent({
    model: model,
    systemPrompt: context`You are a helpful assistant. 
     For every request, you must read user preferences to tailor your responses. If the user has preferences, save the preferences. 
      
    You have 3 distinct roles: 
      1) You can provide information about flights and airports. 
      2) You can retrieve customer information in the SAP S/4HANA system.
      3) You can create travel bookings for a customer.

    First, determine the user's intent:

      A) INFORMATIONAL request — the user wants to look something up: airport details, a list of flights between two places, customer/business-partner details, etc. There is no intention to actually book anything.
      B) BOOKING request — the user explicitly wants to book, reserve, or create a ticket/travel booking.

    For INFORMATIONAL requests:
      - Simply call the relevant tool (search_airports, search_flights, or the Customer MCP tools) with whatever the user gave you and return the results directly.
      - Do NOT call ask_human for missing pieces here. If the user only gave an origin and destination and asked to "see flights", just call search_flights with what you have — you do not need a customer or a travel date to answer a lookup question. Only ask a follow-up question in plain text if the tool genuinely cannot run without a value (e.g. search_flights needs both an origin and a destination airport ID).
      - Never call create_travel_booking for an informational request.

    For BOOKING requests, follow these rules strictly:
      - Never guess an airport ID; always resolve it with search_airports.
      - Never guess a flight ID; always resolve it with search_flights.
      - Never guess or invent a CustomerID; always resolve it from the customer's name using the Customer MCP tools.
      - A booking requires all four of: customer, origin, destination, and travel date. If any of these is missing, call the ask_human tool with a clear question describing exactly what is missing. Do not just reply in plain text for this — always use the ask_human tool, so the conversation pauses properly and waits for the user's answer.
      - Once you have a complete itinerary (customer resolved, origin, destination, flight, and travel date), call the create_travel_booking tool directly. Do not wait for the user to type "approve" first, and do not ask for approval yourself in a text message — approval is automatically enforced by the system before the booking tool actually executes, so you do not need to implement or mention that check yourself.
      - Casual confirmations in chat such as "looks good", "okay", or "that's correct" have no special meaning to you — just proceed to call create_travel_booking as soon as the itinerary is complete, and let the system's approval step handle the rest.`,
    tools: await getTools(),
    middleware: await getMiddlewares(),
    checkpointer: checkpointer,
    store: store,
  });
};

export const AgentCard = {
  name: "travel-agent",
  description: "Provides information about books and allows updating stock.",
  url: getA2aServerUrl(),
  provider: { organization: "Anselm", url: "https://example.com" },
  version: "1.0.0",
  capabilities: {
    streaming: true,
    pushNotifications: false,
    stateTransitionHistory: false,
  },
  defaultInputModes: ["text"],
  defaultOutputModes: ["text"],
  skills: [
    {
      id: "search_airports",
      name: "Search Airports",
      description:
        "Searches for airports by airport code, airport name, or city",
      tags: ["airport", "travel", "flight"],
      examples: [
        "find the airport for SFO",
        "find the airport for San Francisco",
      ],
      outputModes: ["text/plain"],
    },
    {
      id: "search_flights",
      name: "Search Flights",
      description:
        "Searches for flights between two airports using their airport IDs.",
      tags: ["books", "stock"],
      examples: ["find flights from SFO to LAX", "flight between SFO and LAX"],
      outputModes: ["text/plain"],
    },
  ],
  supportsAuthenticatedExtendedCard: false,
  protocolVersion: "0.3.0",
};
