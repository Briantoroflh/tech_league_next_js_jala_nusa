import { container } from "@/server/container";
import {
  handleApiError,
  zodErrorResponse,
} from "@/server/http/api-response";
import { marketPricesQuerySchema } from "@/server/modules/market-sync";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsedQuery = marketPricesQuerySchema.safeParse({
      portId: searchParams.get("portId") ?? undefined,
      zoneId: searchParams.get("zoneId") ?? undefined,
      month: searchParams.get("month") ?? undefined,
    });

    if (!parsedQuery.success) {
      return zodErrorResponse(parsedQuery.error);
    }

    const result = await container.marketSyncService.getLatestPrices(
      parsedQuery.data.portId,
      parsedQuery.data.zoneId,
      parsedQuery.data.month,
    );

    return Response.json({ data: result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
