import { NextRequest, NextResponse } from "next/server";
import { proxyGet } from "@/lib/api-proxy";
import { callMcpTool } from "@/lib/mcp-client";

export async function GET() { return proxyGet("/api/firewall/sections"); }

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await callMcpTool("create_firewall_section", {
      display_name: body.display_name,
      section_type: body.section_type ?? "LAYER3",
      stateful: body.stateful ?? true,
      description: body.description ?? "",
      confirm: true,
    });
    const text = result.content?.[0]?.text ?? "";
    return NextResponse.json({ success: true, message: text });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to create section" },
      { status: 500 },
    );
  }
}
