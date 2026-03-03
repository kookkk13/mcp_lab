import { NextRequest, NextResponse } from "next/server";

const mcpUrl = process.env.MCP_URL ?? "http://localhost:8000/mcp";

type McpTextContent = { type: "text"; text: string };
type McpResult = { content: McpTextContent[] };
type McpError = { code?: number; message?: string };
type McpResponse = {
    jsonrpc?: string;
    id?: string | number | null;
    result?: McpResult;
    error?: McpError;
};

type McpHttpResponse = {
    ok: boolean;
    status: number;
    text: string;
    sessionId?: string;
};

function parseMcpMessages(text: string): McpResponse[] {
    const trimmed = text.trim();
    if (!trimmed) return [];

    if (trimmed.startsWith("event:") || trimmed.startsWith("data:")) {
        const messages: McpResponse[] = [];
        for (const line of trimmed.split("\n")) {
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            try {
                messages.push(JSON.parse(data) as McpResponse);
            } catch {
                // skip
            }
        }
        return messages;
    }

    try {
        return [JSON.parse(trimmed) as McpResponse];
    } catch {
        return [];
    }
}

function extractMcpResultOrThrow(text: string): McpResult {
    const messages = parseMcpMessages(text);
    const result = messages.find((m) => m.result)?.result;
    if (result) return result;

    const errorMessage = messages.find((m) => m.error?.message)?.error?.message;
    if (errorMessage) throw new Error(`MCP 오류: ${errorMessage}`);
    throw new Error("MCP 응답에 result 없음");
}

async function postMcp(
    body: Record<string, unknown>,
    sessionId?: string,
): Promise<McpHttpResponse> {
    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
    };
    if (sessionId) headers["mcp-session-id"] = sessionId;

    const res = await fetch(mcpUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
    });

    return {
        ok: res.ok,
        status: res.status,
        text: await res.text(),
        sessionId: res.headers.get("mcp-session-id") ?? undefined,
    };
}

async function openMcpSession(): Promise<string> {
    const initRes = await postMcp({
        jsonrpc: "2.0",
        id: `init-${Date.now()}`,
        method: "initialize",
        params: {
            protocolVersion: "2025-06-18",
            capabilities: {},
            clientInfo: { name: "vsphere-dashboard", version: "0.1.0" },
        },
    });

    const sessionId = initRes.sessionId;
    if (!sessionId) throw new Error("MCP 세션 ID를 받지 못했습니다");
    if (!initRes.ok) {
        const parsed = parseMcpMessages(initRes.text);
        const errorMessage = parsed.find((m) => m.error?.message)?.error?.message;
        throw new Error(errorMessage ?? `MCP initialize 실패 (HTTP ${initRes.status})`);
    }
    extractMcpResultOrThrow(initRes.text);

    const notifyRes = await postMcp(
        { jsonrpc: "2.0", method: "notifications/initialized", params: {} },
        sessionId,
    );
    if (!notifyRes.ok) {
        throw new Error(`MCP initialized 알림 실패 (HTTP ${notifyRes.status})`);
    }

    return sessionId;
}

async function callMcpTool(name: string, args: Record<string, unknown>) {
    const sessionId = await openMcpSession();
    const response = await postMcp(
        {
            jsonrpc: "2.0",
            id: `tool-${Date.now()}`,
            method: "tools/call",
            params: { name, arguments: args },
        },
        sessionId,
    );

    if (!response.ok) {
        const messages = parseMcpMessages(response.text);
        const errorMessage = messages.find((m) => m.error?.message)?.error?.message;
        throw new Error(errorMessage ?? `MCP 호출 실패 (HTTP ${response.status})`);
    }

    return extractMcpResultOrThrow(response.text);
}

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
