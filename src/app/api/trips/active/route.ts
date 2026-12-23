import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { activeTripQuerySchema } from "@/server/modules/trips";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const url = new URL(request.url);
    const vesselIdParam = url.searchParams.get("vesselId");
    const parsedQuery = activeTripQuerySchema.safeParse({
      vesselId: vesselIdParam ?? undefined,
    });

    if (!parsedQuery.success) {
      return zodErrorResponse(parsedQuery.error);
    }

    const data = await container.tripService.getActiveTrip(
      session.user.email,
      parsedQuery.data.vesselId,
    );

    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
