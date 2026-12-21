import { container } from "@/server/container";
import { handleApiError } from "@/server/http/api-response";

export async function GET() {
  try {
    const result = await container.marineWeatherService.getSystemStatus();
    return Response.json({ data: result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
