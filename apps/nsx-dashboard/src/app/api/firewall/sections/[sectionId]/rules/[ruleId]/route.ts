import { NextRequest, NextResponse } from "next/server";
import { proxyGet } from "@/lib/api-proxy";
import { callMcpTool } from "@/lib/mcp-client";

type Ctx = { params: Promise<{ sectionId: string; ruleId: string }> };

export async function GET(_req: NextRequest, context: Ctx) {
  const { sectionId, ruleId } = await context.params;
  return proxyGet(`/api/firewall/sections/${sectionId}/rules/${ruleId}`);
}

export async function PUT(req: NextRequest, context: Ctx) {
  const { sectionId, ruleId } = await context.params;
  try {
    const body = await req.json();
    const args: Record<string, unknown> = {
      section_id: sectionId,
      rule_id: ruleId,
      confirm: true,
    };
    if (body.display_name !== undefined) args.display_name = body.display_name;
    if (body.action !== undefined) args.action = body.action;
    if (body.direction !== undefined) args.direction = body.direction;
    if (body.disabled !== undefined) args.disabled = body.disabled;
    if (body.logged !== undefined) args.logged = body.logged;
    if (body.description !== undefined) args.description = body.description;

    const result = await callMcpTool("update_firewall_rule", args);
    const text = result.content?.[0]?.text ?? "";
    return NextResponse.json({ success: true, message: text });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to update rule" },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: NextRequest, context: Ctx) {
  const { sectionId, ruleId } = await context.params;
  try {
    const result = await callMcpTool("delete_firewall_rule", {
      section_id: sectionId,
      rule_id: ruleId,
      confirm: true,
    });
    const text = result.content?.[0]?.text ?? "";
    return NextResponse.json({ success: true, message: text });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to delete rule" },
      { status: 500 },
    );
  }
}
