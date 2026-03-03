import { NextRequest } from "next/server";
import { proxyGet } from "@/lib/api-proxy";
export async function GET(_req: NextRequest, context: { params: Promise<{ routerId: string }> }) {
  const { routerId } = await context.params;
  return proxyGet(`/api/logical-routers/${routerId}`);
}
