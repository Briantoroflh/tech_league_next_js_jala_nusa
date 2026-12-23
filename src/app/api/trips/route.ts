import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  invalidJsonResponse,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { approveTripSchema } from "@/server/modules/agent-orchestrator";
import { listTripsQuerySchema } from "@/server/modules/trips";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const url = new URL(request.url);
    const parsedQuery = listTripsQuerySchema.safeParse({
      range: url.searchParams.get("range") ?? undefined,
      vesselId: url.searchParams.get("vesselId") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
      page: url.searchParams.get("page") ?? undefined,
      pageSize: url.searchParams.get("pageSize") ?? undefined,
    });

    if (!parsedQuery.success) {
      return zodErrorResponse(parsedQuery.error);
    }

    const data = await container.tripService.listTrips(
      session.user.email,
      parsedQuery.data,
    );

    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return invalidJsonResponse();
    }

    const parsedBody = approveTripSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return zodErrorResponse(parsedBody.error);
    }

    const idempotencyKey =
      request.headers.get("Idempotency-Key")?.trim() ||
      request.headers.get("idempotency-key")?.trim() ||
      undefined;

    const result =
      await container.agentOrchestratorService.approvePlannedTrip(
        session.user.email,
        parsedBody.data,
        idempotencyKey,
      );

    return Response.json(
      { data: result },
      { status: result.idempotentReplay ? 200 : 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
