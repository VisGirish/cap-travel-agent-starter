import cds from "@sap/cds";

export class TravelService extends cds.ApplicationService {
  async init() {
    const { Travels } = this.entities;

    this.before("CREATE", Travels, async (req) => {
      const maxTravelItem = await SELECT.one(`max(ID) as maxID`).from(Travels);
      req.data.ID = (maxTravelItem?.maxID || 0) + 1;
    });

    return super.init();
  }
}
