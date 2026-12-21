export type AgentTraceStatus =
  | "PROCESSING"
  | "COMPLETED"
  | "WAITING_HITL"
  | "ALARM_ACTIVE"
  | "FAILED";

export interface AgentTraceDto {
  traceId: number;
  sessionId: string;
  tripId: number | null;
  stepOrder: number;
  toolName: string;
  status: AgentTraceStatus;
  payloadMetadata: Record<string, unknown> | null;
  createdAt: string;
}
