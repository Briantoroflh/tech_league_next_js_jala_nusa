export interface TripInsightZoneSummary {
  zoneCode: string;
  zoneName: string;
  tripCount: number;
  avgProfit: number;
  avgProfitPerLiter: number;
}

export interface TripInsightTimeSlotSummary {
  label: string;
  range: string;
  tripCount: number;
  avgProfit: number;
  avgProfitPerHour: number;
}

export interface TripInsightTargetSummary {
  tripId: number;
  tripCode: string;
  vesselName: string;
  status: string;
  zoneCode: string;
  zoneName: string;
  targetFishes: string[];
  profit: number;
  fuelLiters: number;
  iceKg: number;
  distanceKm: number;
  durationLabel: string;
  durationHours: number;
  departureTime: string;
  returnTime: string;
  profitPerLiter: number;
  profitPerHour: number;
}

export interface TripInsightBaselineSummary {
  tripCount: number;
  totalProfit: number;
  avgProfit: number;
  avgFuelLiters: number;
  avgIceKg: number;
  avgDistanceKm: number;
  avgDurationHours: number;
  avgProfitPerLiter: number;
  avgProfitPerHour: number;
  earliestDeparture: string;
  latestDeparture: string;
  avgReturnTime: string;
  topFish: { name: string; avgProfit: number; tripCount: number } | null;
  zones: TripInsightZoneSummary[];
  departureSlots: TripInsightTimeSlotSummary[];
}

export interface TripInsightContextModel {
  mode: "OVERALL" | "SINGLE_TRIP";
  totalCompletedOrPastTrips: number;
  targetTrip: TripInsightTargetSummary | null;
  previousBaseline: TripInsightBaselineSummary;
  overallBaseline: TripInsightBaselineSummary;
}
