import { context } from "langchain";

export const SKILLS = [
  {
    name: "manage_travel",
    description:
      "Business logic for searching flights, finding airports, identifying customers, and creating travel bookings.",

    content: context`
# Travel Management

## Available Tools

### search_airports

Searches for airports using an airport code, airport name, city, or country.

Use this tool when the user provides:
- Airport code such as SFO, JFK, FRA
- Airport name
- City
- Country

Never assume an airport ID when the user provides only a city or country.

### search_flights

Searches available flights based on the user's travel requirements.

Use this tool to identify suitable flights based on:
- Origin
- Destination
- Flight date
- Other available flight criteria

Never guess a flight ID.

## Customer

Customer information is provided through the Customer MCP service.

When the user provides a customer name:
1. Use the Customer MCP tools to find the customer.
2. Resolve the customer name to the SAP Business Partner CustomerID.
3. Use the CustomerID when creating a travel booking.

Never pass a person's name as CustomerID.

## Creating a Travel Booking

The createTravelBooking action should only be called after:
1. The customer has been identified.
2. The required flights have been identified.
3. The user has approved the complete travel plan.

The booking requires:
- Description
- CustomerID
- One or more flight bookings

Never create a booking without user approval.

## Business Rules

1. Never guess airport IDs.
2. Never guess flight IDs.
3. Never guess CustomerID.
4. Use the appropriate search tool to resolve missing identifiers.
5. Present the proposed itinerary to the user before creating the booking.
6. Create the booking only after explicit user approval.
`,
  },
];