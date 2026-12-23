import type { TripZoneEvaluationItem } from "./trip-planner-api";

export interface AgentTracePayloadItem {
  traceId: number;
  sessionId: string;
  tripId: number | null;
  stepOrder: number;
  toolName: string;
  status:
    | "PROCESSING"
    | "COMPLETED"
    | "WAITING_HITL"
    | "ALARM_ACTIVE"
    | "FAILED";
  payloadMetadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface PlanTripPayload {
  sessionId: string;
  status: "WAITING_HITL";
  vesselId: number;
  vesselName: string;
  homePortName: string;
  recommendedZoneId: number | null;
  departureTime: string;
  durationHours: number;
  returnEta: string;
  maxRadiusKm: number;
  simulateStorm: boolean;
  zones: TripZoneEvaluationItem[];
  aiBrief: string;
  telegramPreview: string;
  modelUsed: string;
  adkExecuted: boolean;
  traces: AgentTracePayloadItem[];
}

export interface ApproveTripPayload {
  sessionId: string;
  trip: {
    tripId: number;
    vesselId: number;
    targetZoneId: number;
    status: string;
    checklistCount: number;
    targetFishCount: number;
  };
  notification: {
    notificationId: number;
    deliveryStatus: "SENT" | "FAILED";
    simulated: boolean;
    errorMessage: string | null;
  } | null;
  whatsappSummary: string;
  idempotentReplay: boolean;
  traces: AgentTracePayloadItem[];
}

export interface PendingPlanItem {
  sessionId: string;
  status: "WAITING_HITL";
  vesselId: number;
  vesselName: string;
  homePortName: string;
  fuelLiters: number;
  iceKg: number;
  departureTime: string;
  durationHours: number;
  returnEta: string;
  plannedDepartureAt: string;
  estimatedReturnAt: string;
  simulateStorm: boolean;
  maxRadiusKm: number;
  recommendedZoneId: number | null;
  zones: TripZoneEvaluationItem[];
  aiBrief: string;
  telegramPreview: string;
  modelUsed: string;
  createdAt: string;
  expiresAt: string;
}

export async function fetchPendingPlans(
  vesselId?: number,
): Promise<PendingPlanItem[]> {
  const query = vesselId ? `?vesselId=${vesselId}` : "";
  const response = await fetch(`/api/trips/plans${query}`, {
    cache: "no-store",
  });

  const json = (await response.json().catch(() => null)) as {
    data?: PendingPlanItem[];
    error?: { message?: string };
  } | null;

  if (!response.ok || !Array.isArray(json?.data)) {
    throw new Error(
      json?.error?.message ??
        `Gagal memuat daftar rencana menunggu izin (HTTP ${response.status}).`,
    );
  }

  return json.data;
}

export async function deletePendingPlan(
  sessionId: string,
): Promise<{ sessionId: string; deleted: boolean }> {
  const response = await fetch(
    `/api/trips/plans/${encodeURIComponent(sessionId)}`,
    {
      method: "DELETE",
    },
  );

  const json = (await response.json().catch(() => null)) as {
    data?: { sessionId: string; deleted: boolean };
    error?: { message?: string };
  } | null;

  if (!response.ok || !json?.data) {
    throw new Error(
      json?.error?.message ??
        `Gagal menghapus draft rencana (HTTP ${response.status}).`,
    );
  }

  return json.data;
}

export async function requestTripPlan(input: {
  vesselId: number;
  fuelLiters: number;
  iceKg: number;
  departureTime: string;
  durationHours: number;
  simulateStorm: boolean;
}): Promise<PlanTripPayload> {
  const response = await fetch("/api/trips/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const json = (await response.json().catch(() => null)) as {
    data?: PlanTripPayload;
    error?: { message?: string };
  } | null;

  if (!response.ok || !json?.data) {
    throw new Error(
      json?.error?.message ?? `Gagal menjalankan analisis AI (HTTP ${response.status}).`,
    );
  }

  return json.data;
}

export async function approveTripPlan(input: {
  sessionId: string;
  selectedZoneId: number;
  idempotencyKey?: string;
}): Promise<ApproveTripPayload> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (input.idempotencyKey) {
    headers["Idempotency-Key"] = input.idempotencyKey;
  }

  const response = await fetch("/api/trips", {
    method: "POST",
    headers,
    body: JSON.stringify({
      sessionId: input.sessionId,
      selectedZoneId: input.selectedZoneId,
    }),
  });

  const json = (await response.json().catch(() => null)) as {
    data?: ApproveTripPayload;
    error?: { message?: string };
  } | null;

  if (!response.ok || !json?.data) {
    throw new Error(
      json?.error?.message ?? `Gagal menyetujui rencana (HTTP ${response.status}).`,
    );
  }

  return json.data;
}
