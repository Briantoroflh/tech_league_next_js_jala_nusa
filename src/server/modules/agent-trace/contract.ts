import type {
  AgentTraceDto,
  AgentTraceStatus,
} from "./dto/agent-trace-dto";
import type { RecordAgentTraceInputDto } from "./dto/record-agent-trace-dto";

export type { AgentTraceDto, AgentTraceStatus, RecordAgentTraceInputDto };

export interface AgentTraceModuleContract {
  recordTrace(input: RecordAgentTraceInputDto): Promise<AgentTraceDto>;
  getTracesBySession(sessionId: string): Promise<AgentTraceDto[]>;
  getTracesByTrip(tripId: number): Promise<AgentTraceDto[]>;
}
