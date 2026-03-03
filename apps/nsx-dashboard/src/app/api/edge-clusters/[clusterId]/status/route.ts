import { NextRequest } from "next/server";
import { proxyGet } from "@/lib/api-proxy";
export async function GET(_req: NextRequest, context: { params: Promise<{ clusterId: string }> }) {
  const { clusterId } = await context.params;
  return proxyGet(`/api/edge-clusters/${clusterId}/status`);
}
