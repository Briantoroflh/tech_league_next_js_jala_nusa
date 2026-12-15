import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  invalidJsonResponse,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import {
  createVesselSchema,
  listVesselsQuerySchema,
} from "@/server/modules/vessels";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const { searchParams } = new URL(request.url);
    const parsedQuery = listVesselsQuerySchema.safeParse({
      homePortId: searchParams.get("homePortId") ?? undefined,
      search: searchParams.get("search") ?? undefined,
    });

    if (!parsedQuery.success) {
      return zodErrorResponse(parsedQuery.error);
    }

    const result = await container.vesselService.listVesselsForUser(
      session.user.email,
      parsedQuery.data,
    );

    return Response.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return invalidJsonResponse();
    }

    const parsedBody = createVesselSchema.safeParse(body);
    if (!parsedBody.success) {
      return zodErrorResponse(parsedBody.error);
    }

    const created = await container.vesselService.createVesselForUser(
      session.user.email,
      parsedBody.data,
    );

    return Response.json({ data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
