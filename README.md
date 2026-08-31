CAP Travel Agent — Setup & Testing Guide (Human-in-the-Loop)

This guide walks you through getting cap-travel-agent-starter running locally and testing its Human-in-the-Loop (HITL) booking flow. It assumes you're on Windows with VS Code, but the steps are the same on macOS/Linux (just use your regular terminal instead of PowerShell).

1. Prerequisites
   Node.js 20+ and npm (check with node -v / npm -v)
   VS Code
   VS Code extension: REST Client (by Huachao Mao) — used to send test requests from the .http file without needing Postman/curl. Install from the Extensions panel (Ctrl+Shift+X), search "REST Client".
   Access to cap-mcp-s4-bupa — a separate, already-existing local app that exposes customer (SAP Business Partner) lookup via MCP. This agent depends on it being run alongside it (see step 4). Ask whoever shared this project with you for that project too, if you don't already have it.
   Model credentials — see step 3, you need one of the two options there.
2. Get the code running
   Unzip the project (or git clone if it was shared as a repo) into a folder, e.g. C:\AgenticAI\CapStoneProject\cap-travel-agent-starter.
   Open that folder in VS Code.
   Open a terminal in VS Code (Ctrl+`) and install dependencies:
   bash
   npm install
3. Configure the LLM credentials

This project talks to an LLM through srv/agents/travel-agent/agent.js. There are two options already wired in the code — use whichever you have access to.

Option A — SAP AI Core (default, currently active)

The active model is:

js
const model = new OrchestrationClient({
promptTemplating: {
model: { name: "gpt-5.4" },
},
});

This requires SAP AI Core / Orchestration service credentials to be available to the process (typically via cds bind to an AI Core service instance, or a default-env.json / VCAP_SERVICES with an aicore entry, depending on how your BTP subaccount is set up). If you already have SAP AI Core access configured for other SAP CAP projects, reuse the same binding here. If you don't have SAP AI Core access, use Option B instead.

Option B — OpenRouter (simpler, no SAP AI Core needed)

In srv/agents/travel-agent/agent.js, comment out the OrchestrationClient block and uncomment the ChatOpenRouter block instead:

js
const model = new ChatOpenRouter({
model: "nvidia/nemotron-3-ultra-550b-a55b:free",
});

// const model = new OrchestrationClient({
// promptTemplating: {
// model: { name: "gpt-5.4" },
// },
// });

Then create a .env file in the project root (it's already gitignored) with:

OPENROUTER_API_KEY=sk-or-v1-your-key-here

Get a free key at https://openrouter.ai — the model above is on OpenRouter's free tier.

4. Start the Customer MCP server (required dependency)

The agent resolves customer names to SAP Business Partner IDs via a second local app, cap-mcp-s4-bupa, which must be running on port 4005 before you test booking flows.

Open a separate terminal:

bash
cd path\to\cap-mcp-s4-bupa
cds watch

Confirm it's listening on http://localhost:4005/mcp/customer.

Note: the two "informational only" tools (search_airports, search_flights) don't need this server — only customer resolution and the full booking flow do.

5. Start this app

In the cap-travel-agent-starter terminal:

bash
cds watch

It should come up cleanly on http://localhost:4004 with no errors. Open that URL in a browser to confirm the travel-agent and travel services are listed.

Prompt 1: "Find me a flight from Miami to Havana"

Expected behavior: Resolves MIA and HAV airport codes, searches flights, presents options with airline and timing details. No booking is made.

Prompt 2: "Book Jasmine Columbo a flight from San Francisco to Frankfurt for March 8th, 2027"

Expected behavior: Resolves SFO and FRA, finds matching flights, retrieves business partner info (or prompts for customer ID), presents booking summary, and pauses for HITL approval before creating the booking.

Prompt 3: "James Zimmermann is going on a family vacation from Venice to Tokyo on August 20th. Book it."

Expected behavior: Resolves VCE and NRT/HND, finds flights, handles the context of "family vacation", requests any missing information (e.g., customer ID, number of passengers), presents booking summary, and pauses for HITL approval.

Prompt1 works

prompt 2 and 3 works , but it ask for the customer id rather than pulling it from the s4 system

due to lack of time i am submitting it in this stage only
