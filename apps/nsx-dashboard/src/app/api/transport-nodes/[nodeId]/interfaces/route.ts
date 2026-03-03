import { NextRequest } from "next/server";
import { proxyGet } from "@/lib/api-proxy";
export async function GET(_req: NextRequest, context: { params: Promise<{ nodeId: string }> }) {
  const { nodeId } = await context.params;
  return proxyGet(`/api/transport-nodes/${nodeId}/interfaces`);
}
