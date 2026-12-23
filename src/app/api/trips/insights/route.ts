import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { getTripInsightQuerySchema } from "@/server/modules/trip-insights";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const url = new URL(request.url);
    const parsedQuery = getTripInsightQuerySchema.safeParse({
      tripId: url.searchParams.get("tripId") ?? undefined,
      refresh: url.searchParams.get("refresh") ?? undefined,
    });

    if (!parsedQuery.success) {
      return zodErrorResponse(parsedQuery.error);
    }

    const data = await container.tripInsightsService.getInsights(
      session.user.email,
      parsedQuery.data,
    );

    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
