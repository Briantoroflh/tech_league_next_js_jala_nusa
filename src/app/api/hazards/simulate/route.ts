import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  invalidJsonResponse,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { simulateHazardValidationSchema } from "@/server/modules/hazard-alerts";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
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

    const parsed = simulateHazardValidationSchema.safeParse(rawBody);
    if (!parsed.success) {
      return zodErrorResponse(parsed.error);
    }

    const data = await container.hazardAlertsService.simulateHazard(
      session.user.email,
      parsed.data,
    );

    return Response.json({ data }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
