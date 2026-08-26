namespace sap.capire.travels;

using {
    sap,
    managed
} from '@sap/cds/common';
using {sap.capire.flights as x} from './xflights';

entity Travels : managed {
    key ID          : Integer @readonly;
        CustomerID  : String(10);
        Description : String(1024);
        Bookings    : Composition of many Bookings
                          on Bookings.Travel = $self;
}

entity Bookings {
    key Travel : Association to Travels;
    key Pos    : Integer @readonly;
        Flight : Association to x.Flights;
}

type Price : Decimal(9, 4);
