import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  apiErrorResponse,
  handleApiError,
  invalidJsonResponse,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { updateChecklistSchema } from "@/server/modules/trips";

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
    const tripId = Number(id);
    if (!Number.isInteger(tripId) || tripId <= 0) {
      return apiErrorResponse(
        400,
        "INVALID_TRIP_ID",
        "Parameter id pelayaran harus berupa bilangan bulat positif",
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return invalidJsonResponse();
    }

    const parsedBody = updateChecklistSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return zodErrorResponse(parsedBody.error);
    }

    const data = await container.tripService.updateChecklist(
      session.user.email,
      tripId,
      parsedBody.data,
    );

    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
