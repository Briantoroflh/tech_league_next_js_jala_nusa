import { container } from "@/server/container";
import {
  handleApiError,
  zodErrorResponse,
} from "@/server/http/api-response";
import { zonesWeatherQuerySchema } from "@/server/modules/marine-weather";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsedQuery = zonesWeatherQuerySchema.safeParse({
      simulateStorm: searchParams.get("simulateStorm") ?? undefined,
      refresh: searchParams.get("refresh") ?? undefined,
    });

    if (!parsedQuery.success) {
      return zodErrorResponse(parsedQuery.error);
    }

    const result = await container.marineWeatherService.getZonesWithWeather({
      simulateStorm: parsedQuery.data.simulateStorm,
      refresh: parsedQuery.data.refresh,
    });

    return Response.json({ data: result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
