import { NextResponse } from "next/server";

const mcpUrl = process.env.MCP_URL ?? "http://localhost:8000/mcp";

type McpTextContent = { type: "text"; text: string };
type McpResult = { content: McpTextContent[] };
type McpResponse = { jsonrpc: string; id: string; result: McpResult };

export async function GET() {
  try {
    const res = await fetch(mcpUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "1",
        method: "tools/call",
        params: {
          name: "list_folders",
          arguments: { folder_type: "VIRTUAL_MACHINE" },
        },
      }),
    });

    const text = await res.text();
    let resultText = "";

    if (text.startsWith("event:") || text.startsWith("data:")) {
      for (const line of text.split("\n")) {
        if (line.startsWith("data:")) {
          const data = JSON.parse(line.slice(5).trim()) as McpResponse;
          if (data.result) {
            resultText = data.result.content?.[0]?.text ?? "";
            break;
          }
        }
      }
    } else {
      const data = JSON.parse(text) as McpResponse;
      resultText = data.result?.content?.[0]?.text ?? "";
    }

    // Parse folder lines: "• name (ID: group-vXXXX)"
    const folders: { id: string; name: string }[] = [];
    for (const line of resultText.split("\n")) {
      const match = line.match(/•\s+(.+?)\s+\(ID:\s+(.+?)\)/);
      if (match) {
        folders.push({ name: match[1], id: match[2] });
      }
    }

    return NextResponse.json({ folders });
  } catch {
    return NextResponse.json(
      { error: "폴더 목록 조회 실패" },
      { status: 500 },
    );
  }
}
