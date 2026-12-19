import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { listPortsQuerySchema } from "@/server/modules/vessels";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const { searchParams } = new URL(request.url);
    const parsedQuery = listPortsQuerySchema.safeParse({
      search: searchParams.get("search") ?? undefined,
    });

    if (!parsedQuery.success) {
      return zodErrorResponse(parsedQuery.error);
    }

    const options = await container.vesselService.listCaptainOptionsForUser(
      session.user.email,
      parsedQuery.data.search,
    );

    return Response.json({ data: options }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
