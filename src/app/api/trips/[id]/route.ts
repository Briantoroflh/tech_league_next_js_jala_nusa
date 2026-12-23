import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  apiErrorResponse,
  handleApiError,
  unauthorizedResponse,
} from "@/server/http/api-response";

export async function GET(
  _request: Request,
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

    const data = await container.tripService.getTripDetail(
      session.user.email,
      tripId,
    );

    if (!data) {
      return apiErrorResponse(
        404,
        "TRIP_NOT_FOUND",
        "Pelayaran tidak ditemukan",
      );
    }

    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
