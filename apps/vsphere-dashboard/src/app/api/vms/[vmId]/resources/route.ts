import { NextRequest, NextResponse } from "next/server";
import { callMcpTool } from "@/lib/mcp-client";

type ModifyBody = {
    cpu_count?: number;
    memory_gb?: number;
};

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ vmId: string }> },
) {
    const { vmId } = await context.params;
    let body: ModifyBody;
    try {
        body = (await req.json()) as ModifyBody;
    } catch {
        return NextResponse.json({ error: "잘못된 요청" }, { status: 400 });
    }

    const { cpu_count, memory_gb } = body;
    if (cpu_count == null && memory_gb == null) {
        return NextResponse.json({ error: "cpu_count 또는 memory_gb를 지정하세요" }, { status: 400 });
    }

    try {
        const args: Record<string, unknown> = { vm_id: vmId, confirm: true };
        if (cpu_count != null) args.cpu_count = cpu_count;
        if (memory_gb != null) args.memory_gb = memory_gb;

        const result = await callMcpTool("modify_vm_resources", args);
        const resultText = result.content?.[0]?.text ?? "";
        return NextResponse.json({ success: true, message: resultText });
    } catch (e) {
        const msg = e instanceof Error ? e.message : "리소스 변경 실패";
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
