import type { AgentTraceStatus } from "./agent-trace-dto";

export interface RecordAgentTraceInputDto {
  sessionId: string;
  tripId?: number | null;
  stepOrder: number;
  toolName: string;
  status: AgentTraceStatus;
  payloadMetadata?: Record<string, unknown> | null;
}
