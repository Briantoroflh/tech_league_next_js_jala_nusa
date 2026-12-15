import { getSession } from "@/server/auth";
import { container } from "@/server/container";
import {
  handleApiError,
  invalidJsonResponse,
  unauthorizedResponse,
  zodErrorResponse,
} from "@/server/http/api-response";
import { switchRoleSchema } from "@/server/modules/vessels";

export async function PATCH(request: Request) {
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

    const parsedBody = switchRoleSchema.safeParse(body);
    if (!parsedBody.success) {
      return zodErrorResponse(parsedBody.error);
    }

    const result = await container.vesselService.switchRoleForUser(
      session.user.email,
      parsedBody.data,
    );

    return Response.json({ data: result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
