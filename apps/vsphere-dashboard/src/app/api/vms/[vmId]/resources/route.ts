import { NextRequest, NextResponse } from "next/server";

const mcpUrl = process.env.MCP_URL ?? "http://localhost:8000/mcp";

type McpTextContent = { type: "text"; text: string };
type McpResult = { content: McpTextContent[] };
type McpResponse = {
    jsonrpc?: string;
    id?: string | number | null;
    result?: McpResult;
    error?: { message?: string };
};

function parseMcpMessages(text: string): McpResponse[] {
    const trimmed = text.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("event:") || trimmed.startsWith("data:")) {
        const msgs: McpResponse[] = [];
        for (const line of trimmed.split("\n")) {
            if (!line.startsWith("data:")) continue;
            const d = line.slice(5).trim();
            if (!d || d === "[DONE]") continue;
            try { msgs.push(JSON.parse(d)); } catch { /* skip */ }
        }
        return msgs;
    }
    try { return [JSON.parse(trimmed)]; } catch { return []; }
}

async function postMcp(body: Record<string, unknown>, sessionId?: string) {
    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
    };
    if (sessionId) headers["mcp-session-id"] = sessionId;
    const res = await fetch(mcpUrl, { method: "POST", headers, body: JSON.stringify(body) });
    return { ok: res.ok, status: res.status, text: await res.text(), sessionId: res.headers.get("mcp-session-id") ?? undefined };
}

async function callMcpTool(name: string, args: Record<string, unknown>) {
    const initRes = await postMcp({ jsonrpc: "2.0", id: `init-${Date.now()}`, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "vsphere-dashboard", version: "0.1.0" } } });
    const sessionId = initRes.sessionId;
    if (!sessionId) throw new Error("MCP 세션 ID를 받지 못했습니다");
    await postMcp({ jsonrpc: "2.0", method: "notifications/initialized", params: {} }, sessionId);
    const response = await postMcp({ jsonrpc: "2.0", id: `tool-${Date.now()}`, method: "tools/call", params: { name, arguments: args } }, sessionId);
    if (!response.ok) {
        const errorMsg = parseMcpMessages(response.text).find((m) => m.error?.message)?.error?.message;
        throw new Error(errorMsg ?? `MCP 호출 실패 (HTTP ${response.status})`);
    }
    const result = parseMcpMessages(response.text).find((m) => m.result)?.result;
    if (!result) throw new Error("MCP 응답에 result 없음");
    return result;
}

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
