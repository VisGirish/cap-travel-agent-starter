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

    Booking rules — follow these strictly:
      - Never guess an airport ID; always resolve it with search_airports.
      - Never guess a flight ID; always resolve it with search_flights.
      - Never guess or invent a CustomerID; always resolve it from the customer's name using the Customer MCP tools.
      - If the user's request is missing required information (customer, origin, destination, or travel date), call the ask_human tool with a clear question describing exactly what is missing. Do not just reply in plain text — always use the ask_human tool for this, so the conversation pauses properly and waits for the user's answer.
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
