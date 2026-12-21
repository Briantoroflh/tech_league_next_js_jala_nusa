import type {
  AgentTraceDto,
  AgentTraceModuleContract,
  RecordAgentTraceInputDto,
} from "./contract";
import type { AgentTraceRepository } from "./repository";

export class AgentTraceService implements AgentTraceModuleContract {
  constructor(private readonly repository: AgentTraceRepository) {}

  async recordTrace(input: RecordAgentTraceInputDto): Promise<AgentTraceDto> {
    return this.repository.insert(input);
  }

  async getTracesBySession(sessionId: string): Promise<AgentTraceDto[]> {
    return this.repository.findBySession(sessionId);
  }

  async getTracesByTrip(tripId: number): Promise<AgentTraceDto[]> {
    return this.repository.findByTrip(tripId);
  }
}
