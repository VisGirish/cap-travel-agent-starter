import cds from "@sap/cds";

export class TravelAgentService extends cds.ApplicationService {
  async init() {
    const TravelService = await cds.connect.to("TravelService");

    /** Helper function to get today's date in YYYY-MM-DD format. */
    const today = () => new Date().toISOString().slice(0, 10);

    this.on("createTravelBooking", async (req) => {
      let { Bookings } = req.data;
      let BeginDate = Bookings?.at(0)?.FlightDate || today();
      let EndDate = Bookings?.at(-1)?.FlightDate || today();
      let [{ ID }] = await TravelService.create("Travels", {
        Description: req.data.Description,
        CustomerID: req.data.CustomerID,
        Bookings: Bookings.map((b, i) => ({
          Flight_ID: b.FlightID,
          Pos: i + 1,
        })),
      });
      return { ID };
    });

    return super.init();
  }
}
