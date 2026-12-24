import "server-only";

import { db } from "@/server/db";
import {
  AgentOrchestratorRepository,
  AgentOrchestratorService,
} from "@/server/modules/agent-orchestrator";
import {
  AgentTraceRepository,
  AgentTraceService,
} from "@/server/modules/agent-trace";
import {
  FishingZonesRepository,
  FishingZonesService,
} from "@/server/modules/fishing-zones";
import {
  HazardAlertsRepository,
  HazardAlertsService,
} from "@/server/modules/hazard-alerts";
import {
  MarineWeatherRepository,
  MarineWeatherService,
} from "@/server/modules/marine-weather";
import {
  MarketSyncRepository,
  MarketSyncService,
} from "@/server/modules/market-sync";
import {
  NotificationRepository,
  NotificationService,
} from "@/server/modules/notifications";
import {
  SafetyWatchdogRepository,
  SafetyWatchdogService,
} from "@/server/modules/safety-watchdog";
import { TripPlannerService } from "@/server/modules/trip-planner";
import {
  TripInsightsRepository,
  TripInsightsService,
} from "@/server/modules/trip-insights";
import { TripRepository, TripService } from "@/server/modules/trips";
import { VesselRepository, VesselService } from "@/server/modules/vessels";

const vesselRepository = new VesselRepository(db);
const vesselService = new VesselService(vesselRepository);

const marketSyncRepository = new MarketSyncRepository(db);
const marketSyncService = new MarketSyncService(marketSyncRepository);

const fishingZonesRepository = new FishingZonesRepository(db);
const fishingZonesService = new FishingZonesService(fishingZonesRepository);

const marineWeatherRepository = new MarineWeatherRepository(db);
const marineWeatherService = new MarineWeatherService(
  marineWeatherRepository,
  marketSyncService,
);

const tripPlannerService = new TripPlannerService(
  vesselService,
  marketSyncService,
  marineWeatherService,
  fishingZonesService,
);

const agentTraceRepository = new AgentTraceRepository(db);
const agentTraceService = new AgentTraceService(agentTraceRepository);

const notificationRepository = new NotificationRepository(db);
const notificationService = new NotificationService(notificationRepository);

const tripRepository = new TripRepository(db);
const tripService = new TripService(tripRepository, notificationService);

const tripInsightsRepository = new TripInsightsRepository(db);
const tripInsightsService = new TripInsightsService(
  tripInsightsRepository,
  tripService,
);

const safetyWatchdogRepository = new SafetyWatchdogRepository(db);
const safetyWatchdogService = new SafetyWatchdogService(
  safetyWatchdogRepository,
  tripService,
  marineWeatherService,
  notificationService,
  agentTraceService,
);

const hazardAlertsRepository = new HazardAlertsRepository(db);
const hazardAlertsService = new HazardAlertsService(
  hazardAlertsRepository,
  tripService,
  marineWeatherService,
  notificationService,
  safetyWatchdogService,
);

const agentOrchestratorRepository = new AgentOrchestratorRepository(db);
const agentOrchestratorService = new AgentOrchestratorService(
  agentOrchestratorRepository,
  vesselService,
  marketSyncService,
  marineWeatherService,
  tripPlannerService,
  tripService,
  notificationService,
  agentTraceService,
);

export const container = {
  vesselService,
  marketSyncService,
  fishingZonesService,
  marineWeatherService,
  tripPlannerService,
  agentTraceService,
  notificationService,
  tripService,
  tripInsightsService,
  safetyWatchdogService,
  hazardAlertsService,
  agentOrchestratorService,
};
