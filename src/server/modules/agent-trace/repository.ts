import { asc, eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import { agentTraceLogs } from "@/server/db/jalanusa-schema";
import type {
  AgentTraceDto,
  RecordAgentTraceInputDto,
} from "./contract";

function mapRow(row: typeof agentTraceLogs.$inferSelect): AgentTraceDto {
  return {
    traceId: row.traceId,
    sessionId: row.sessionId,
    tripId: row.tripId ?? null,
    stepOrder: row.stepOrder,
    toolName: row.toolName,
    status: row.status,
    payloadMetadata:
      row.payloadMetadata && typeof row.payloadMetadata === "object"
        ? (row.payloadMetadata as Record<string, unknown>)
        : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export class AgentTraceRepository {
  constructor(private readonly db: Database) {}

  async insert(input: RecordAgentTraceInputDto): Promise<AgentTraceDto> {
    const [row] = await this.db
      .insert(agentTraceLogs)
      .values({
        sessionId: input.sessionId,
        tripId: input.tripId ?? null,
        stepOrder: input.stepOrder,
        toolName: input.toolName,
        status: input.status,
        payloadMetadata: input.payloadMetadata ?? null,
      })
      .returning();

    return mapRow(row);
  }

  async findBySession(sessionId: string): Promise<AgentTraceDto[]> {
    const rows = await this.db
      .select()
      .from(agentTraceLogs)
      .where(eq(agentTraceLogs.sessionId, sessionId))
      .orderBy(asc(agentTraceLogs.stepOrder), asc(agentTraceLogs.traceId));

    return rows.map(mapRow);
  }

  async findByTrip(tripId: number): Promise<AgentTraceDto[]> {
    const rows = await this.db
      .select()
      .from(agentTraceLogs)
      .where(eq(agentTraceLogs.tripId, tripId))
      .orderBy(asc(agentTraceLogs.stepOrder), asc(agentTraceLogs.traceId));

    return rows.map(mapRow);
  }
}
