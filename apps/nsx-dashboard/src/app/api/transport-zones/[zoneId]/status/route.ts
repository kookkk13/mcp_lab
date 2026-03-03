import { NextRequest } from "next/server";
import { proxyGet } from "@/lib/api-proxy";
export async function GET(_req: NextRequest, context: { params: Promise<{ zoneId: string }> }) {
  const { zoneId } = await context.params;
  return proxyGet(`/api/transport-zones/${zoneId}/status`);
}
