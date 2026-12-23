import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  unauthorizedResponse,
} from "@/server/http/api-response";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const { sessionId } = await context.params;
    const trimmedSessionId = sessionId.trim();
    if (!trimmedSessionId) {
      return Response.json(
        { error: { code: "INVALID_SESSION_ID", message: "ID sesi tidak valid." } },
        { status: 400 },
      );
    }

    const data = await container.agentOrchestratorService.deletePendingPlan(
      session.user.email,
      trimmedSessionId,
    );

    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
