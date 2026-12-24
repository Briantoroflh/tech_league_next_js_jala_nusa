import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  apiErrorResponse,
  handleApiError,
  invalidJsonResponse,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { respondHazardValidationSchema } from "@/server/modules/hazard-alerts";

export async function POST(
  request: Request,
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

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return invalidJsonResponse();
    }

    const parsed = respondHazardValidationSchema.safeParse(rawBody);
    if (!parsed.success) {
      return zodErrorResponse(parsed.error);
    }

    const data = await container.hazardAlertsService.respondToHazard(
      session.user.email,
      hazardEventId,
      parsed.data,
    );

    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
