import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { callMcpTool } from "@/lib/mcp-client";

const backendBaseUrl =
  process.env.VSPHERE_API_URL ?? "http://localhost:8081";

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
