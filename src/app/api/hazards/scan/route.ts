import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  unauthorizedResponse,
} from "@/server/http/api-response";

export async function POST(request: Request) {
  try {
    const cronSecret = process.env.WATCHDOG_CRON_SECRET?.trim();
    const authHeader = request.headers.get("authorization");
    const isCronAuthorized =
      Boolean(cronSecret) && authHeader === `Bearer ${cronSecret}`;

    if (isCronAuthorized) {
      const data = await container.hazardAlertsService.scanHazards();
      return Response.json({ data });
    }

    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const data = await container.hazardAlertsService.scanHazards(
      session.user.email,
    );
    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
