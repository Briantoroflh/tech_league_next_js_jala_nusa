import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  invalidJsonResponse,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import {
  updateVesselSchema,
  vesselIdParamSchema,
} from "@/server/modules/vessels";

interface VesselRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: VesselRouteContext) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const { id } = await context.params;
    const parsedId = vesselIdParamSchema.safeParse(id);
    if (!parsedId.success) {
      return zodErrorResponse(parsedId.error, "id");
    }

    const vessel = await container.vesselService.getVesselDetailForUser(
      session.user.email,
      parsedId.data,
    );

    return Response.json({ data: vessel }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request, context: VesselRouteContext) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const { id } = await context.params;
    const parsedId = vesselIdParamSchema.safeParse(id);
    if (!parsedId.success) {
      return zodErrorResponse(parsedId.error, "id");
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return invalidJsonResponse();
    }

    const parsedBody = updateVesselSchema.safeParse(body);
    if (!parsedBody.success) {
      return zodErrorResponse(parsedBody.error);
    }

    const updated = await container.vesselService.updateVesselForUser(
      session.user.email,
      parsedId.data,
      parsedBody.data,
    );

    return Response.json({ data: updated }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: VesselRouteContext) {
  try {
    const session = await getSession();
    if (!session?.user?.email) {
      return unauthorizedResponse();
    }

    const { id } = await context.params;
    const parsedId = vesselIdParamSchema.safeParse(id);
    if (!parsedId.success) {
      return zodErrorResponse(parsedId.error, "id");
    }

    const result = await container.vesselService.deleteVesselForUser(
      session.user.email,
      parsedId.data,
    );

    return Response.json({ data: result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
