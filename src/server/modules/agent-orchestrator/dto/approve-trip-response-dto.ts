import type { AgentTraceDto } from "@/server/modules/agent-trace/contract";
import type { TelegramNotificationResultDto } from "@/server/modules/notifications/contract";
import type { SavedTripDto } from "@/server/modules/trips/contract";

export interface ApproveTripResponseDto {
  sessionId: string;
  trip: SavedTripDto;
  notification: TelegramNotificationResultDto | null;
  whatsappSummary: string;
  idempotentReplay: boolean;
  traces: AgentTraceDto[];
}
