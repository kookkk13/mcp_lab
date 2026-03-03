import { NextRequest } from "next/server";
import { proxyGet } from "@/lib/api-proxy";
export async function GET(_req: NextRequest, context: { params: Promise<{ switchId: string }> }) {
  const { switchId } = await context.params;
  return proxyGet(`/api/logical-switches/${switchId}`);
}
