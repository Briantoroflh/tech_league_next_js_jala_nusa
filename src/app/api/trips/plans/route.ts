import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  unauthorizedResponse,
} from "@/server/http/api-response";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const url = new URL(request.url);
    const rawVesselId = url.searchParams.get("vesselId");
    const vesselId =
      rawVesselId && Number.isInteger(Number(rawVesselId)) && Number(rawVesselId) > 0
        ? Number(rawVesselId)
        : undefined;

    const data = await container.agentOrchestratorService.listPendingPlans(
      session.user.email,
      vesselId,
    );

    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
