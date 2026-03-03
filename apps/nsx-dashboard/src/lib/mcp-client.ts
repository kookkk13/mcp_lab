/**
 * NSX MCP JSON-RPC client for firewall CRUD operations.
 * Used server-side in Next.js API routes.
 */

const mcpUrl = process.env.NSX_MCP_URL ?? "http://localhost:8001/mcp";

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
  if (errorMessage) throw new Error(`MCP error: ${errorMessage}`);
  throw new Error("No result in MCP response");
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
      clientInfo: { name: "nsx-dashboard", version: "0.1.0" },
    },
  });

  const sessionId = initRes.sessionId;
  if (!sessionId) throw new Error("Failed to get MCP session ID");
  if (!initRes.ok) {
    const parsed = parseMcpMessages(initRes.text);
    const errorMessage = parsed.find((m) => m.error?.message)?.error?.message;
    throw new Error(errorMessage ?? `MCP initialize failed (HTTP ${initRes.status})`);
  }
  extractMcpResultOrThrow(initRes.text);

  const notifyRes = await postMcp(
    { jsonrpc: "2.0", method: "notifications/initialized", params: {} },
    sessionId,
  );
  if (!notifyRes.ok) {
    throw new Error(`MCP initialized notification failed (HTTP ${notifyRes.status})`);
  }

  return sessionId;
}

export async function callMcpTool(name: string, args: Record<string, unknown>) {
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
    throw new Error(errorMessage ?? `MCP call failed (HTTP ${response.status})`);
  }

  return extractMcpResultOrThrow(response.text);
}
