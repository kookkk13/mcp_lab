import { NextRequest } from "next/server";
import { proxyGet } from "@/lib/api-proxy";
export async function GET(_req: NextRequest, context: { params: Promise<{ sectionId: string }> }) {
  const { sectionId } = await context.params;
  return proxyGet(`/api/firewall/sections/${sectionId}`);
}
