import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  unauthorizedResponse,
} from "@/server/http/api-response";

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const data = await container.hazardAlertsService.getActiveHazards(
      session.user.email,
    );
    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
