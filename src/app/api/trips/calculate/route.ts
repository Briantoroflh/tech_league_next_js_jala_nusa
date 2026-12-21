import { container } from "@/server/container";
import {
  handleApiError,
  invalidJsonResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { evaluateZonesSchema } from "@/server/modules/trip-planner";

export async function POST(request: Request) {
  try {
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return invalidJsonResponse();
    }

    const parsedBody = evaluateZonesSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return zodErrorResponse(parsedBody.error);
    }

    const result = await container.tripPlannerService.evaluateZones(
      parsedBody.data,
    );

    return Response.json({ data: result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
