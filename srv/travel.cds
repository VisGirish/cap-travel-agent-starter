using {
  sap.capire.travels as our,
                        sap
} from '../db/xtravels';
using {sap.capire.flights as x} from '../db/xflights';

service TravelService {

  @readonly
  entity Airlines          as projection on x.Airlines;

  @readonly
  entity Airports          as projection on x.Airports;

  @readonly
  entity Flights           as projection on x.Flights;

  entity Travels           as projection on our.Travels;

  @readonly
  entity Bookings          as projection on our.Bookings;
}
