import { NextRequest } from "next/server";
import { proxyGet } from "@/lib/api-proxy";
export async function GET(_req: NextRequest, context: { params: Promise<{ portId: string }> }) {
  const { portId } = await context.params;
  return proxyGet(`/api/logical-ports/${portId}`);
}
