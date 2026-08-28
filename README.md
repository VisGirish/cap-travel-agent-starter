# cap-travel-agent-starter

A starter template to build a CAP-based AI Travel Agent. Your agent talks to users, searches for flights, and books trips — all by calling services inside the same CAP process.

---

## What's in the box?

You get a fake travel agency backend with real-looking data:

- **5 airlines** — Sunset Wings, Green Albatros, European Airlines, Oceania, Fly Africa
- **49 airports** worldwide
- **55 flights** connecting them

All of this lives in two CAP services you connect to from your agent code.

| Service              | What it does                                                                                     |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| `TravelService`      | Read Airlines, Airports, Flights. Read/write Travels and Bookings.                               |
| `TravelAgentService` | One action: `createTravelBooking`. Wraps creating a trip + its flight bookings in a single call. |

Your agent's job: chat with a user, query `TravelService` for flight options, then finalize the booking through `TravelAgentService.createTravelBooking`.

---

## The Data Model

```mermaid
erDiagram
    Airlines ||--o{ Flights : flies
    Airports ||--o{ Flights : "origin (from)"
    Airports ||--o{ Flights : "destination (to)"
    Travels ||--o{ Bookings : contains
    Bookings }o--|| Flights : on

    Airlines {
        string ID PK
        string name
        string icon
    }

    Airports {
        string ID PK
        string name
        string city
        string country
    }

    Flights {
        string ID PK "e.g. SW0001"
        string aircraft
        time departure
        time arrival
        int distance
    }

    Travels {
        int ID PK
        string CustomerID "SAP BP number"
        string Description
    }

    Bookings {
        int Pos PK
    }
```

### How it fits together

- **Airlines** fly **Flights** (one airline → many flights)
- **Airports** have **Flights** arriving and departing (one airport → many flights in both directions)
- **Travels** contain **Bookings** (one trip → one or more flight bookings)
- **Bookings** reference a **Flight** (linking a trip to specific flights)

---

## How the agent works

```
User: "I want to fly SFO to FRA on March 8th"
        │
        ▼
┌─────────────────────────┐
│ 1. Understand the ask   │  from = SFO, to = FRA, date = 2027-03-08
└───────────┬─────────────┘
            ▼
┌─────────────────────────┐
│ 2. Find airport codes   │  TravelService.read("Airports")
│    (if user said city   │  Match city names to airport IDs
│     names instead)      │
└───────────┬─────────────┘
            ▼
┌─────────────────────────┐
│ 3. Search flights       │  TravelService.read("Flights")
│    between those        │  Filter by origin & destination
│    airports             │  Expand airline details
└───────────┬─────────────┘
            ▼
┌─────────────────────────┐
│ 4. Present to user      │  "Found SW0058: SFO→FRA, 1:45 PM"
│    Let them pick        │  User picks the flight
└───────────┬─────────────┘
            ▼
┌─────────────────────────┐
│ 5. Book it              │  Agent.send("createTravelBooking", {
│                         │    Description, CustomerID, Bookings
│                         │  })
└───────────┬─────────────┘
            ▼
     "Booked! Travel ID: 3"
```

---

## Connecting from code

Your agent runs inside the same CAP process. Connect to services like this:

```js
import cds from "@sap/cds";

// --- Query reference data (flights, airports, airlines) ---
const travel = await cds.connect.to("TravelService");

// Filter airports by city name
const query = SELECT.from("Airports").where("city", "like", "%San Francisco%").limit(5);
const airports = await travel.run(query);

// Get flights between two airports, with airline details
const query = SELECT.from("Flights").columns("ID", "aircraft", "origin.name", "origin.city", "destination.name", "destination.city", "departure", "arrival", "airline.name").where({
  origin_ID: "SFO",
  destination_ID: "FRA"
});

// --- Book a trip ---
const agent = await cds.connect.to("TravelAgentService");
const result = await agent.send({
  event: "createTravelBooking",
  data: {
    Description: "Weekend in Frankfurt",
    CustomerID: "000287",
    Bookings: [
      {
        FlightID: "SW0058",
        FlightDate: "2027-03-08"
      }
    ]
  }
});

console.log(`Booked! Travel ID: ${result.ID}`);
```

---

## `createTravelBooking` cheatsheet

| Field                   | Type         | Required         | Where to get it                                                                                                  |
| ----------------------- | ------------ | ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| `Description`           | `String`     | Yes              | Free text from the user (e.g. "Family vacation to Tokyo")                                                        |
| `CustomerID`            | `String(10)` | Yes              | SAP Business Partner number. Derive this from the **mock S/4 MCP service** based on the user making the booking. |
| `Bookings`              | array        | Yes (at least 1) |                                                                                                                  |
| `Bookings[].FlightID`   | `String`     | Yes              | From your flight search results (e.g. `"SW0058"`)                                                                |
| `Bookings[].FlightDate` | `Date`       | Yes              | Ask the user when they want to travel (`"YYYY-MM-DD"`)                                                           |

**Returns:** `{ ID: Integer }` — the new Travel ID.

---

## How to run

```bash
npm install
npm start
```

The server starts at `http://localhost:4004`. Your agent connects from within the same process — no HTTP calls needed for the travel logic.

---

## Sample prompts

Try these on your agent. They go from dead simple to trickier scenarios.

| #   | Prompt                                                                                        | What it tests                                                                                                          |
| --- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1   | *"Book me a flight from San Francisco to Frankfurt for March 8th, 2027."*                     | Simple direct booking. Should find `SW0058` or `SW0059`.                                                               |
| 2   | *"I want to fly from Miami to Havana on June 1st and come back on June 5th."*                 | Round trip — two flights in one `createTravelBooking` call. `GA0325` out, `GA0327` back.                               |
| 3   | *"What flights go from New York to Miami?"*                                                   | City with multiple airports. NYC has JFK and EWR. Only EWR→MIA exists (`SW1537`/`SW1538`). Agent must figure this out. |
| 4   | *"Show me European Airlines flights from Frankfurt to New York."*                             | Filter by airline name. Should return `EA0404`/`EA0405` (FRA→JFK).                                                     |
| 5   | *"Plan a multi-city: San Francisco → Singapore on Jan 10, then Singapore → Tokyo on Jan 13."* | Two legs in one trip. `SW0001` (SFO→SIN) + `SW0013` (SIN→NRT).                                                         |
| 6   | *"I need to fly from JFK to Orlando next Friday."*                                            | Relative date parsing. JFK→MCO: `GA0066`/`GA0067` or `SW0066`.                                                         |
| 7   | *"Book NRT to FRA for December 1st."*                                                         | Airport codes given directly — no name resolution needed. `OC0412`/`OC0413`.                                           |
| 8   | *"Find me a flight from Berlin to London."*                                                   | No direct flights exist. Agent must handle gracefully and say "nothing found."                                         |
| 9   | *"I'm going on a family vacation from Venice to Tokyo on August 20th. Book it."*              | Extract description from conversation. `FA0788`/`FA0790` (VCE→NRT).                                                    |
| 10  | *"Plan a trip NYC → Frankfurt: leave Monday, return Friday."*                                 | Multi-airport city + round trip + relative days. `EA0406` (JFK→FRA) + `EA0404` (FRA→JFK), or EWR route.                |
