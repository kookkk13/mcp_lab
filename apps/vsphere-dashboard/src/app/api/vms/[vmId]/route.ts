import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";

const backendBaseUrl =
  process.env.VSPHERE_API_URL ?? "http://localhost:8081";
const mcpUrl = process.env.MCP_URL ?? "http://localhost:8000/mcp";

/* ---- MCP helpers (shared pattern) ---- */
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

/* ---- GET: VM Detail ---- */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ vmId: string }> },
) {
  const { vmId } = await context.params;
  const hostname = req.nextUrl.searchParams.get("hostname")?.trim();
  const query = hostname ? `?hostname=${encodeURIComponent(hostname)}` : "";

  try {
    const response = await fetch(
      `${backendBaseUrl}/api/vms/${encodeURIComponent(vmId)}${query}`,
      { cache: "no-store" },
    );
    const body = await response.text();
    return new NextResponse(body, {
      status: response.status,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  } catch {
    return NextResponse.json(
      { error: "백엔드 API 연결 실패: VSPHERE_API_URL 확인 필요" },
      { status: 502 },
    );
  }
}

/* ---- DELETE: VM 삭제 (vSphere + DB) ---- */
export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ vmId: string }> },
) {
  const { vmId } = await context.params;

  try {
    // 1. Delete from vSphere via MCP
    const result = await callMcpTool("delete_vm", { vm_id: vmId, confirm: true });
    const resultText = result.content?.[0]?.text ?? "";

    // 2. Delete from DB
    await pool.query("DELETE FROM vms WHERE vcenter_id = $1", [vmId]);

    return NextResponse.json({ success: true, message: resultText });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "VM 삭제 실패";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
