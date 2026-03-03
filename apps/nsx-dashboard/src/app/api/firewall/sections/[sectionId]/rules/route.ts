import { NextRequest, NextResponse } from "next/server";
import { proxyGet } from "@/lib/api-proxy";
import { callMcpTool } from "@/lib/mcp-client";

export async function GET(_req: NextRequest, context: { params: Promise<{ sectionId: string }> }) {
  const { sectionId } = await context.params;
  return proxyGet(`/api/firewall/sections/${sectionId}/rules`);
}

export async function POST(req: NextRequest, context: { params: Promise<{ sectionId: string }> }) {
  const { sectionId } = await context.params;
  try {
    const body = await req.json();
    const result = await callMcpTool("create_firewall_rule", {
      section_id: sectionId,
      display_name: body.display_name,
      action: body.action ?? "ALLOW",
      direction: body.direction ?? "IN_OUT",
      ip_protocol: body.ip_protocol ?? "IPV4_IPV6",
      sources: body.sources ?? "",
      destinations: body.destinations ?? "",
      description: body.description ?? "",
      confirm: true,
    });
    const text = result.content?.[0]?.text ?? "";
    return NextResponse.json({ success: true, message: text });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to create rule" },
      { status: 500 },
    );
  }
}
