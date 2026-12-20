import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  invalidJsonResponse,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { syncMarketSchema } from "@/server/modules/market-sync";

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

    const parsedBody = syncMarketSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return zodErrorResponse(parsedBody.error);
    }

    const result = await container.marketSyncService.syncMarketData(
      parsedBody.data.portId,
      parsedBody.data.force,
    );

    return Response.json({ data: result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
