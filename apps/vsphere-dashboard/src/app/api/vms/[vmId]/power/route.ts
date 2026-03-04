import { NextRequest, NextResponse } from "next/server";
import { callMcpTool } from "@/lib/mcp-client";

type PowerBody = { action: "on" | "off" };

export async function POST(
    req: NextRequest,
    context: { params: Promise<{ vmId: string }> },
) {
    const { vmId } = await context.params;
    let body: PowerBody;
    try {
        body = (await req.json()) as PowerBody;
    } catch {
        return NextResponse.json({ error: "잘못된 요청" }, { status: 400 });
    }

    const { action } = body;
    if (action !== "on" && action !== "off") {
        return NextResponse.json({ error: "action은 'on' 또는 'off'이어야 합니다" }, { status: 400 });
    }

    const toolName = action === "on" ? "power_on_vm" : "power_off_vm";

    try {
        const result = await callMcpTool(toolName, { vm_id: vmId });
        const resultText = result.content?.[0]?.text ?? "";
        return NextResponse.json({ success: true, message: resultText });
    } catch (e) {
        const msg = e instanceof Error ? e.message : "전원 작업 실패";
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
