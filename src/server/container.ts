import "server-only";

import { db } from "@/server/db";
import {
  MarketSyncRepository,
  MarketSyncService,
} from "@/server/modules/market-sync";
import { VesselRepository, VesselService } from "@/server/modules/vessels";

const vesselRepository = new VesselRepository(db);
const vesselService = new VesselService(vesselRepository);

const marketSyncRepository = new MarketSyncRepository(db);
const marketSyncService = new MarketSyncService(marketSyncRepository);

export const container = {
  vesselService,
  marketSyncService,
};
