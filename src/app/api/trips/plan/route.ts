import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  invalidJsonResponse,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { planTripSchema } from "@/server/modules/agent-orchestrator";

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

    const parsedBody = planTripSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return zodErrorResponse(parsedBody.error);
    }

    const result =
      await container.agentOrchestratorService.runPlanningWorkflow(
        session.user.email,
        parsedBody.data,
      );

    return Response.json({ data: result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
