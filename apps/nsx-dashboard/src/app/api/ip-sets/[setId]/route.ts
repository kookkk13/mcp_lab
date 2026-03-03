import { NextRequest } from "next/server";
import { proxyGet } from "@/lib/api-proxy";
export async function GET(_req: NextRequest, context: { params: Promise<{ setId: string }> }) {
  const { setId } = await context.params;
  return proxyGet(`/api/ip-sets/${setId}`);
}
