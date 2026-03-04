import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { callMcpTool } from "@/lib/mcp-client";

const defaultVmFolderName = "김유정";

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
