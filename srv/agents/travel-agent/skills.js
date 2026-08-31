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
  {
    name: "manage_travel_booking",

    description:
      "Business logic for preparing and creating travel bookings, including customer resolution and human approval before booking.",

    content: context`
  # Travel Booking Management
 
  ## Purpose
 
  This skill manages the process of booking a flight after the user
  explicitly requests a booking.
 
  Booking is different from flight search.
 
  Searching for flights is read-only.
 
  Creating a travel booking creates persistent business data and
  therefore requires explicit human approval before execution.
 
  ## Booking Flow
 
  Follow this sequence:
 
  1. Understand the user's booking request.
 
  2. Resolve the origin and destination airports.
 
  3. Identify the requested flight date.
 
  4. Search for matching flights.
 
  5. Select a flight only when the user has provided enough information
     to identify the intended flight.
 
  6. Retrieve the customer / business partner information if a
     customer ID is available through the available tools.
 
  7. If a customer ID is required but cannot be determined,
     ask the user for the customer ID.
 
  8. Prepare a complete booking summary.
 
  9. Ask the user to approve the booking.
 
  10. Only after approval call create_travel_booking.
 
  ## Airport Resolution
 
  If the user provides city names:
 
  Example:
 
  "Book me a flight from San Francisco to Frankfurt"
 
  Resolve:
 
  San Francisco -> SFO
  Frankfurt -> FRA
 
  Use search_airport when airport codes are not provided.
 
  Never guess airport codes.
 
  If the user provides airport codes directly:
 
  "Book me a flight from SFO to FRA"
 
  use SFO and FRA directly.
 
  ## Flight Search
 
  Use search_flights to find flights matching:
 
  - Origin airport
  - Destination airport
  - Flight date, when supported by the tool
 
  Do not invent flights.
 
  Do not invent flight dates.
 
  Do not book a flight that was not returned by search_flights.
 
  ## Date Handling
 
  The requested flight date must be preserved.
 
  Example:
 
  User:
  "Book me a flight from San Francisco to Frankfurt for March 8, 2027"
 
  Required date:
 
  2027-03-08
 
  The booking must use:
 
  FlightDate = "2027-03-08"
 
  Do not use today's date unless the user explicitly requested today.
 
  ## Customer Information
 
  A booking requires a CustomerID.
 
  If the customer information tools can identify the customer,
  use them.
 
  Never invent a CustomerID.
 
  If the customer cannot be identified automatically,
  ask the user for the CustomerID.
 
  Example:
 
  "Please provide your SAP Business Partner / Customer ID so I can
  prepare the booking."
 
  Do not call create_travel_booking without a valid CustomerID.
 
  ## Booking Summary
 
  Before creating the booking, present a summary containing:
 
  - Customer
  - Customer ID
  - Origin airport
  - Destination airport
  - Flight ID
  - Airline
  - Flight date
  - Departure time
  - Arrival time
  - Aircraft
 
  Example:
 
  Booking summary:
 
  Customer: John Doe
  Customer ID: 0000000093
 
  Flight: SW0001
  Route: SFO → FRA
  Date: March 8, 2027
  Departure: 18:30
  Arrival: 14:00
  Airline: Example Airlines
  Aircraft: A320
 
  The user must approve this booking before it is created.
 
  ## Human-in-the-Loop
 
  The create_travel_booking tool requires human approval.
 
  Never bypass the approval step.
 
  The booking tool is responsible for creating persistent
  travel/booking data.
 
  The expected flow is:
 
  search_airport
      ↓
  search_flights
      ↓
  customer lookup
      ↓
  booking summary
      ↓
  HUMAN APPROVAL
      ↓
  create_travel_booking
 
  If the user rejects the booking:
 
  - Do not call create_travel_booking.
  - Ask whether they want to select another flight or change
    the booking details.
 
  If the user approves:
 
  - Continue with create_travel_booking using exactly the
    approved flight and customer information.
 
  ## Important Rules
 
  1. Never create a booking without explicit approval.
 
  2. Never invent CustomerID.
 
  3. Never invent FlightID.
 
  4. Never invent airport codes.
 
  5. Never invent flight availability.
 
  6. Preserve the requested flight date.
 
  7. Do not call create_travel_booking during flight search.
 
  8. Only use create_travel_booking after all mandatory information
     has been collected and the booking has been approved.
 
  9. After successful booking, report the returned Travel ID.
 
  ## Example
 
  User:
 
  "Book me a flight from San Francisco to Frankfurt for March 8, 2027"
 
  Process:
 
  1. Resolve San Francisco -> SFO.
  2. Resolve Frankfurt -> FRA.
  3. Search flights for SFO -> FRA on 2027-03-08.
  4. Present matching flights.
  5. Resolve/retrieve customer information.
  6. If CustomerID is missing, ask the user for it.
  7. Present booking summary.
  8. Wait for human approval.
  9. After approval:
 
     create_travel_booking({
       description: "Flight from San Francisco to Frankfurt on March 8, 2027",
       customerId: "<approved customer ID>",
       bookings: [
         {
           flightId: "<selected flight ID>",
           flightDate: "2027-03-08"
         }
       ]
     })
 
  10. Report the created Travel ID.
  `,
  },
];
