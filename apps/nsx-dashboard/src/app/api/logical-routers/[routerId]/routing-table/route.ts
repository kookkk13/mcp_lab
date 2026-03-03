import { NextRequest } from "next/server";
import { proxyGet } from "@/lib/api-proxy";
export async function GET(req: NextRequest, context: { params: Promise<{ routerId: string }> }) {
  const { routerId } = await context.params;
  const tnId = req.nextUrl.searchParams.get("transport_node_id") ?? "";
  const query = tnId ? `?transport_node_id=${encodeURIComponent(tnId)}` : "";
  return proxyGet(`/api/logical-routers/${routerId}/routing-table${query}`);
}
