import "server-only";

import { db } from "@/server/db";
import { VesselRepository, VesselService } from "@/server/modules/vessels";

const vesselRepository = new VesselRepository(db);
const vesselService = new VesselService(vesselRepository);

export const container = {
  vesselService,
};
