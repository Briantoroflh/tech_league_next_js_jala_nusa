import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  invalidJsonResponse,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { approveTripSchema } from "@/server/modules/agent-orchestrator";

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
