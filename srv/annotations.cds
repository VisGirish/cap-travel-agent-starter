using {TravelService} from './travel';

annotate TravelService.Travels with {
     Description @assert: (case
                                when Description               is null
                                     then 'Description is required'
                                when length(trim(Description)) <  3
                                     then 'Description is too short'
                           end);
     CustomerID  @assert: (case
                                when CustomerID is null
                                     then 'Customer must be specified'
                           end);
}

annotate TravelService.Bookings with {
     Travel @mandatory;
}
