import "server-only";

import type { ZodError } from "zod";
import { AgentOrchestratorModuleError } from "@/server/modules/agent-orchestrator";
import { HazardAlertError } from "@/server/modules/hazard-alerts";
import { MarineWeatherModuleError } from "@/server/modules/marine-weather";
import { MarketSyncModuleError } from "@/server/modules/market-sync";
import { SafetyWatchdogError } from "@/server/modules/safety-watchdog";
import { TripInsightsModuleError } from "@/server/modules/trip-insights";
import { TripPlannerModuleError } from "@/server/modules/trip-planner";
import { TripModuleError } from "@/server/modules/trips";
import { VesselModuleError } from "@/server/modules/vessels";

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export function apiErrorResponse(
  status: number,
  code: string,
  message: string,
  details?: ApiErrorDetail[],
): Response {
  return Response.json(
    {
      error: {
        code,
        message,
        ...(details && details.length > 0 ? { details } : {}),
      },
    },
    { status },
  );
}

export function zodErrorResponse(
  error: ZodError,
  fallbackField?: string,
): Response {
  const details: ApiErrorDetail[] = error.issues.map((issue) => {
    const field =
      issue.path.length > 0 ? issue.path.join(".") : fallbackField;
    return {
      ...(field ? { field } : {}),
      message: issue.message,
    };
  });

  return apiErrorResponse(400, "VALIDATION_ERROR", "Input tidak valid", details);
}

export function unauthorizedResponse(): Response {
  return apiErrorResponse(
    401,
    "UNAUTHORIZED",
    "Sesi autentikasi tidak valid atau telah berakhir",
  );
}

export function invalidJsonResponse(): Response {
  return apiErrorResponse(
    400,
    "INVALID_JSON",
    "Body request harus berupa JSON yang valid",
  );
}

export function handleApiError(error: unknown): Response {
  if (
    error &&
    typeof error === "object" &&
    "digest" in error &&
    typeof error.digest === "string"
  ) {
    throw error;
  }

  if (error instanceof VesselModuleError) {
    return apiErrorResponse(
      error.statusCode,
      error.code,
      error.message,
      error.details,
    );
  }

  if (error instanceof MarketSyncModuleError) {
    return apiErrorResponse(
      error.statusCode,
      error.code,
      error.message,
      error.details,
    );
  }

  if (error instanceof MarineWeatherModuleError) {
    return apiErrorResponse(
      error.statusCode,
      error.code,
      error.message,
      error.details,
    );
  }

  if (error instanceof TripPlannerModuleError) {
    return apiErrorResponse(
      error.statusCode,
      error.code,
      error.message,
      error.details,
    );
  }

  if (error instanceof TripInsightsModuleError) {
    return apiErrorResponse(error.statusCode, error.code, error.message);
  }

  if (error instanceof TripModuleError) {
    return apiErrorResponse(
      error.statusCode,
      error.code,
      error.message,
      error.details,
    );
  }

  if (error instanceof AgentOrchestratorModuleError) {
    return apiErrorResponse(
      error.statusCode,
      error.code,
      error.message,
      error.details,
    );
  }

  if (error instanceof SafetyWatchdogError) {
    return apiErrorResponse(error.statusCode, error.code, error.message);
  }

  if (error instanceof HazardAlertError) {
    return apiErrorResponse(error.statusCode, error.code, error.message);
  }

  console.error("Unhandled API error:", error);

  return apiErrorResponse(
    500,
    "INTERNAL_SERVER_ERROR",
    "Terjadi kesalahan pada server",
  );
}
