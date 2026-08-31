service TravelAgentService {
     action invoke(message: String) returns String;
    /**
     * Persist a confirmed travel itinerary (header + flight bookings) into the
     * xtravels TravelService DB so the trip shows up in the Fiori UI.
     * Call this AFTER the user has approved a complete plan.
     * Returns the new Travel ID and Description.
     */
    action createTravelBooking(
                        /**
                         * Free-text trip description, e.g. "Weekend in Paris".
                         */
                        Description: String    @mandatory,

                        /**
                         * Customer ID — SAP Business Partner number. Numeric string, max 10
                         * characters (e.g. "0000000093"). Do NOT pass a person's name; query
                         * the Customers entity to find the ID for a given name first.
                         */
                        CustomerID: String(10) @mandatory,

                        /**
                         * Flight bookings to attach to the trip; must be non-empty.
                         * The trip's BeginDate / EndDate are derived server-side as
                         * `[min(FlightDate) - 1 day, max(FlightDate) + 1 day]`, so just pass the
                         * actual flight dates and don't worry about the trip period.
                         */
                        Bookings: many {

        /**
         * Flight ID, e.g. "SW0001".
         */
        FlightID   : String;

        /**
         * Flight date, e.g. "2023-06-01".
         */
        FlightDate : Date;
    }

    ) returns {
        ID         : Integer;
    };

    action testSearchAirports(
        search : String
    ) returns String;

    action testSearchFlights(
    originAirportId : String,
    destinationAirportId : String
) returns String;
}
