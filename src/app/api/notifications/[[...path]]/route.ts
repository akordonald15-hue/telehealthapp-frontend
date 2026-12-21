import { type NextRequest } from "next/server";
import { forwardNamespaceRequest } from "@/lib/server/backend-proxy";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path?: string[] }> };
async function forward(request: NextRequest, context: Context) {
  const segments = (await context.params).path ?? [];
  const path = segments.join("/");
  const uuid = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
  const allowed = path === "preferences" ? ["GET", "PATCH"]
    : path === "push-subscriptions" ? ["GET", "POST"]
    : path === "push-subscriptions/revoke" ? ["POST"]
    : new RegExp(`^push-subscriptions/${uuid}$`).test(path) ? ["DELETE"]
    : new RegExp(`^resolve/${uuid}$`).test(path) ? ["GET"] : [];
  if (!allowed.includes(request.method)) return Response.json({ detail: "Not found." }, { status: 404 });
  return forwardNamespaceRequest(request, context.params, "/notifications", { backendTrailingSlash: true });
}
export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };
