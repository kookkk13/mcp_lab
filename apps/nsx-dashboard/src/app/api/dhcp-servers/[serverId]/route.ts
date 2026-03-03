import { NextRequest } from "next/server";
import { proxyGet } from "@/lib/api-proxy";
export async function GET(_req: NextRequest, context: { params: Promise<{ serverId: string }> }) {
  const { serverId } = await context.params;
  return proxyGet(`/api/dhcp-servers/${serverId}`);
}
