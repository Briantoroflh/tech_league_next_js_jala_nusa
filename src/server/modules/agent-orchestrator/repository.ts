import { desc, eq, sql } from "drizzle-orm";
import type { Database } from "@/server/db";
import { jobs, jobTraces, users } from "@/server/db/jalanusa-schema";
import type { TripPlanDraftModel } from "./model/trip-plan-draft-model";

export interface PlanningJobRow {
  jobId: number;
  status:
    | "PENDING"
    | "RUNNING"
    | "WAITING_HITL"
    | "COMPLETED"
    | "FAILED"
    | "CANCELLED";
  tripId: number | null;
  result: TripPlanDraftModel | null;
}

export class AgentOrchestratorRepository {
  constructor(private readonly db: Database) {}

  async findUserByEmail(
    email: string,
  ): Promise<{ userId: number; fullName: string } | null> {
    const [row] = await this.db
      .select({
        userId: users.userId,
        fullName: users.fullName,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    return row ?? null;
  }

  async createPlanningJob(input: {
    sessionId: string;
    userId: number | null;
    payload: Record<string, unknown>;
  }): Promise<number> {
    const [row] = await this.db
      .insert(jobs)
      .values({
        jobType: "TRIP_PLANNING",
        triggeredBy: input.userId,
        status: "RUNNING",
        attemptCount: 1,
        startedAt: new Date(),
        payload: {
          ...input.payload,
          sessionId: input.sessionId,
        },
      })
      .returning({ jobId: jobs.jobId });

    return row.jobId;
  }

  async upsertJobTrace(input: {
    jobId: number;
    stepOrder: number;
    stepName: string;
    status: "STARTED" | "COMPLETED" | "WAITING_HITL" | "FAILED" | "SKIPPED";
    message?: string;
    traceMetadata?: Record<string, unknown>;
  }): Promise<void> {
    const now = new Date();
    await this.db
      .insert(jobTraces)
      .values({
        jobId: input.jobId,
        stepOrder: input.stepOrder,
        stepName: input.stepName,
        status: input.status,
        message: input.message ?? null,
        traceMetadata: input.traceMetadata ?? null,
        startedAt: now,
        finishedAt: input.status === "STARTED" ? null : now,
      })
      .onConflictDoUpdate({
        target: [jobTraces.jobId, jobTraces.stepOrder],
        set: {
          stepName: input.stepName,
          status: input.status,
          message: input.message ?? null,
          traceMetadata: input.traceMetadata ?? null,
          finishedAt: input.status === "STARTED" ? null : now,
        },
      });
  }

  async markJobWaitingHitl(
    jobId: number,
    draft: TripPlanDraftModel,
  ): Promise<void> {
    await this.db
      .update(jobs)
      .set({
        status: "WAITING_HITL",
        result: draft,
      })
      .where(eq(jobs.jobId, jobId));
  }

  async markJobFailed(jobId: number, errorMessage: string): Promise<void> {
    await this.db
      .update(jobs)
      .set({
        status: "FAILED",
        errorMessage,
        completedAt: new Date(),
      })
      .where(eq(jobs.jobId, jobId));
  }

  async findPlanningJobBySessionId(
    sessionId: string,
  ): Promise<PlanningJobRow | null> {
    const [row] = await this.db
      .select({
        jobId: jobs.jobId,
        status: jobs.status,
        tripId: jobs.tripId,
        result: jobs.result,
      })
      .from(jobs)
      .where(
        sql`${jobs.jobType} = 'TRIP_PLANNING' AND ${jobs.payload}->>'sessionId' = ${sessionId}`,
      )
      .orderBy(desc(jobs.jobId))
      .limit(1);

    if (!row) return null;

    return {
      jobId: row.jobId,
      status: row.status,
      tripId: row.tripId ?? null,
      result: (row.result as TripPlanDraftModel | null) ?? null,
    };
  }

  async claimApprovalLock(jobId: number): Promise<boolean> {
    const updated = await this.db
      .update(jobs)
      .set({
        status: "RUNNING",
      })
      .where(
        sql`${jobs.jobId} = ${jobId} AND ${jobs.status} = 'WAITING_HITL'`,
      )
      .returning({ jobId: jobs.jobId });

    return updated.length > 0;
  }

  async releaseApprovalLock(jobId: number): Promise<void> {
    await this.db
      .update(jobs)
      .set({
        status: "WAITING_HITL",
      })
      .where(sql`${jobs.jobId} = ${jobId} AND ${jobs.status} = 'RUNNING'`);
  }

  async markJobApproved(
    jobId: number,
    tripId: number,
    updatedDraft: TripPlanDraftModel,
  ): Promise<void> {
    await this.db
      .update(jobs)
      .set({
        status: "COMPLETED",
        tripId,
        result: updatedDraft,
        completedAt: new Date(),
      })
      .where(eq(jobs.jobId, jobId));
  }
}
