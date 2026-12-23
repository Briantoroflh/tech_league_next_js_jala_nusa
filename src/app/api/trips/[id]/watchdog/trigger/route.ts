import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  apiErrorResponse,
  handleApiError,
  invalidJsonResponse,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { triggerWatchdogValidationSchema } from "@/server/modules/safety-watchdog";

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
    const tripId = Number(id);
    if (!Number.isInteger(tripId) || tripId <= 0) {
      return apiErrorResponse(
        400,
        "INVALID_TRIP_ID",
        "Parameter id pelayaran harus berupa bilangan bulat positif",
      );
    }

    let rawBody: unknown = {};
    const text = await request.text();
    if (text.trim().length > 0) {
      try {
        rawBody = JSON.parse(text);
      } catch {
        return invalidJsonResponse();
      }
    }

    const parsedBody = triggerWatchdogValidationSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return zodErrorResponse(parsedBody.error);
    }

    const data = await container.safetyWatchdogService.triggerOverdueWatchdog(
      tripId,
      parsedBody.data,
    );

    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
