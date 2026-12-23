import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  apiErrorResponse,
  handleApiError,
  unauthorizedResponse,
} from "@/server/http/api-response";

export async function POST(request: Request) {
  try {
    const cronSecret = process.env.WATCHDOG_CRON_SECRET?.trim();
    const authHeader = request.headers.get("authorization");
    const isCronAuthorized =
      Boolean(cronSecret) && authHeader === `Bearer ${cronSecret}`;

    if (!isCronAuthorized) {
      const session = await getSession();
      if (!session?.user?.email) {
        return unauthorizedResponse();
      }
      const actor = await container.tripService.resolveActorByEmail(
        session.user.email,
      );
      if (!actor || actor.roleCode !== "PETUGAS_DERMAGA") {
        return apiErrorResponse(
          403,
          "FORBIDDEN",
          "Hanya scheduler resmi atau PETUGAS_DERMAGA yang dapat menjalankan scan watchdog.",
        );
      }
    }

    const data = await container.safetyWatchdogService.scanOverdueTrips();
    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
