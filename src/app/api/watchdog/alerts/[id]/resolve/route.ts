import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  apiErrorResponse,
  handleApiError,
  invalidJsonResponse,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { resolveAlertValidationSchema } from "@/server/modules/safety-watchdog";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const { id } = await context.params;
    const alertId = Number(id);
    if (!Number.isInteger(alertId) || alertId <= 0) {
      return apiErrorResponse(
        400,
        "INVALID_ALERT_ID",
        "Parameter id peringatan watchdog harus berupa bilangan bulat positif",
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return invalidJsonResponse();
    }

    const parsedBody = resolveAlertValidationSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return zodErrorResponse(parsedBody.error);
    }

    const data = await container.safetyWatchdogService.resolveWatchdogAlert(
      session.user.email,
      alertId,
      parsedBody.data,
    );

    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
