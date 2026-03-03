import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";

const mcpUrl = process.env.MCP_URL ?? "http://localhost:8000/mcp";
const defaultVmFolderName = "김유정";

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
        // Ignore non-JSON SSE lines.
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

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function isToolFailureText(text: string): boolean {
  const normalized = normalizeWhitespace(text).toLowerCase();
  if (!normalized) return true;
  if (normalized.includes("vm created successfully")) return false;

  const failureHints = [
    "error:",
    "error in",
    "failed",
    "not found",
    "inaccessible",
    "missing",
    "denied",
    "authentication failed",
    "connection failed",
  ];
  return failureHints.some((hint) => normalized.includes(hint));
}

function extractVmId(text: string): string | undefined {
  return text.match(/\bvm-\d+\b/i)?.[0];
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
  const initId = `init-${Date.now()}`;
  const initPayload = {
    jsonrpc: "2.0",
    id: initId,
    method: "initialize",
    params: {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "vsphere-dashboard", version: "0.1.0" },
    },
  };

  const initRes = await postMcp(initPayload);
  const sessionId = initRes.sessionId;
  if (!sessionId) throw new Error("MCP 세션 ID를 받지 못했습니다");
  if (!initRes.ok) {
    const parsed = parseMcpMessages(initRes.text);
    const errorMessage = parsed.find((m) => m.error?.message)?.error?.message;
    throw new Error(errorMessage ?? `MCP initialize 실패 (HTTP ${initRes.status})`);
  }
  extractMcpResultOrThrow(initRes.text);

  const notifyRes = await postMcp(
    {
      jsonrpc: "2.0",
      method: "notifications/initialized",
      params: {},
    },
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

type CreateVmBody = {
  name: string;
  guest_os: string;
  cpu_count: number;
  memory_gb: number;
  disk_size_gb: number;
  owner_id: number;
  network?: string;
  datastore?: string;
};

export async function POST(req: NextRequest) {
  let body: CreateVmBody;
  try {
    body = (await req.json()) as CreateVmBody;
  } catch {
    return NextResponse.json({ error: "잘못된 요청" }, { status: 400 });
  }

  const { name, guest_os, cpu_count, memory_gb, disk_size_gb, owner_id, network, datastore } = body;

  if (!name || !guest_os || !cpu_count || !memory_gb || !owner_id) {
    return NextResponse.json({ error: "필수 필드 누락" }, { status: 400 });
  }

  try {
    // 1. Call vSphere MCP to create VM
    const mcpArgs: Record<string, unknown> = {
      name,
      guest_os,
      cpu_count,
      memory_gb,
      disk_size_gb: disk_size_gb || 40,
      confirm: true,
    };
    if (network) mcpArgs.network = network;
    if (datastore) mcpArgs.datastore = datastore;
    mcpArgs.folder = defaultVmFolderName;

    const mcpResult = await callMcpTool("create_vm", mcpArgs);
    const resultText = mcpResult.content?.[0]?.text ?? "";
    if (isToolFailureText(resultText)) {
      throw new Error(`vSphere VM 생성 실패: ${normalizeWhitespace(resultText) || "원인 미상"}`);
    }

    let vcenterId = extractVmId(resultText);

    // Verify VM exists before inserting DB record (provision-vm workflow alignment)
    const verifyTarget = vcenterId ?? name;
    const verifyResult = await callMcpTool("get_vm_details", { vm_id: verifyTarget });
    const verifyText = verifyResult.content?.[0]?.text ?? "";
    if (isToolFailureText(verifyText)) {
      throw new Error(`VM 생성 확인 실패: ${normalizeWhitespace(verifyText) || "상세 정보 없음"}`);
    }

    if (!vcenterId) {
      vcenterId = extractVmId(verifyText);
    }
    if (!vcenterId) {
      throw new Error("VM은 생성된 것으로 보이지만 VM ID를 확인하지 못했습니다");
    }

    // 2. Insert record into PostgreSQL
    const { rows } = await pool.query(
      `INSERT INTO vms (name, vcenter_id, power_state, cpu, memory_gb, owner_id)
       VALUES ($1, $2, 'POWERED_OFF', $3, $4, $5)
       RETURNING id, name, vcenter_id, owner_id`,
      [name, vcenterId, cpu_count, memory_gb, owner_id],
    );

    return NextResponse.json({
      success: true,
      vm: rows[0],
      vcenter_message: resultText,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "VM 생성 실패";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
