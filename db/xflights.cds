using {
  Country,
  cuid,
  managed
} from '@sap/cds/common';


namespace sap.capire.flights;

/**
 * A scheduled flight on a specific date, combining route and flight data.
 */
entity Flights : managed {
  key ID          : String(11); // e.g. SW0001
      aircraft    : String;
      airline     : Association to Airlines;
      origin      : Association to Airports;
      destination : Association to Airports;
      departure   : Time;
      arrival     : Time;
      distance    : Integer; // in kilometers
}

entity Airlines : cuid, managed {
  name    : String;
  icon    : String;
  flights : Association to many Flights
              on flights.airline = $self;
}

entity Airports : cuid, managed {
  name       : String;
  city       : String;
  country    : Country;
  arrivals   : Association to many Flights
                 on arrivals.destination = $self;
  departures : Association to many Flights
                 on departures.origin = $self;
}
