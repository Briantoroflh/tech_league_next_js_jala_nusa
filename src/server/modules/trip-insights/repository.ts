import { and, desc, eq, isNull } from "drizzle-orm";
import type { db as databaseClient } from "@/server/db";
import { tripInsights } from "@/server/db/jalanusa-schema";
import type { TripInsightItemDto } from "./dto/trip-insight-item-dto";
import type { TripInsightMode } from "./dto/trip-insight-response-dto";

type DatabaseInstance = typeof databaseClient;

export interface CachedTripInsightRecord {
  insightId: number;
  contextHash: string;
  itemsJson: TripInsightItemDto[];
  source: "LLM" | "FALLBACK";
  modelName: string | null;
  generatedAt: Date;
}

export class TripInsightsRepository {
  constructor(private readonly db: DatabaseInstance) {}

  async findLatestByScope(
    userId: number,
    scope: TripInsightMode,
    tripId: number | null,
    contextHash: string,
  ): Promise<CachedTripInsightRecord | null> {
    const tripFilter =
      tripId === null
        ? isNull(tripInsights.tripId)
        : eq(tripInsights.tripId, tripId);

    const rows = await this.db
      .select({
        insightId: tripInsights.insightId,
        contextHash: tripInsights.contextHash,
        itemsJson: tripInsights.itemsJson,
        source: tripInsights.source,
        modelName: tripInsights.modelName,
        generatedAt: tripInsights.generatedAt,
      })
      .from(tripInsights)
      .where(
        and(
          eq(tripInsights.userId, userId),
          eq(tripInsights.scope, scope),
          tripFilter,
          eq(tripInsights.contextHash, contextHash),
        ),
      )
      .orderBy(desc(tripInsights.generatedAt))
      .limit(1);

    return rows[0] ?? null;
  }

  async saveInsight(input: {
    userId: number;
    scope: TripInsightMode;
    tripId: number | null;
    contextHash: string;
    itemsJson: TripInsightItemDto[];
    source: "LLM" | "FALLBACK";
    modelName: string | null;
  }): Promise<CachedTripInsightRecord> {
    const [inserted] = await this.db
      .insert(tripInsights)
      .values({
        userId: input.userId,
        scope: input.scope,
        tripId: input.tripId,
        contextHash: input.contextHash,
        itemsJson: input.itemsJson,
        source: input.source,
        modelName: input.modelName,
      })
      .returning({
        insightId: tripInsights.insightId,
        contextHash: tripInsights.contextHash,
        itemsJson: tripInsights.itemsJson,
        source: tripInsights.source,
        modelName: tripInsights.modelName,
        generatedAt: tripInsights.generatedAt,
      });

    return inserted;
  }
}
