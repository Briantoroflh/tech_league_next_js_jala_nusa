import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  apiErrorResponse,
  handleApiError,
  unauthorizedResponse,
} from "@/server/http/api-response";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const { id } = await context.params;
    const hazardEventId = Number(id);
    if (!Number.isInteger(hazardEventId) || hazardEventId <= 0) {
      return apiErrorResponse(
        400,
        "INVALID_HAZARD_ID",
        "Parameter id peringatan bencana harus berupa bilangan bulat positif.",
      );
    }

    const data = await container.hazardAlertsService.resolveHazard(
      session.user.email,
      hazardEventId,
    );

    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
