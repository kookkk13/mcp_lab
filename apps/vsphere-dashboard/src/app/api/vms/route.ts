import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";

const backendBaseUrl =
  process.env.VSPHERE_API_URL ?? "http://localhost:8081";

type VmItem = {
  id: string;
  name: string;
  power_state: string;
  cpu_count: number | null;
  memory_mib: number | null;
  memory_gib: number | null;
};

type VmListResponse = {
  source: string;
  total: number;
  power_summary: Record<string, number>;
  items: VmItem[];
};

export async function GET(req: NextRequest) {
  const hostname = req.nextUrl.searchParams.get("hostname")?.trim();
  const query = hostname ? `?hostname=${encodeURIComponent(hostname)}` : "";

  try {
    const response = await fetch(`${backendBaseUrl}/api/vms${query}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      const body = await response.text();
      return new NextResponse(body, {
        status: response.status,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    }

    const data = (await response.json()) as VmListResponse;

    const ownerMap = new Map<string, number>();
    try {
      // Merge owner info from DB. If DB is unavailable, return VM list without owner mapping.
      const { rows: dbVms } = await pool.query(
        "SELECT vcenter_id, owner_id FROM vms WHERE vcenter_id IS NOT NULL",
      );
      for (const row of dbVms) {
        if (row.vcenter_id) ownerMap.set(row.vcenter_id, row.owner_id);
      }
    } catch (dbError) {
      console.error("Owner mapping DB query failed:", dbError);
    }

    const enrichedItems = (data.items ?? []).map((vm) => ({
      ...vm,
      owner_id: ownerMap.get(vm.id) ?? null,
    }));

    return NextResponse.json({
      ...data,
      items: enrichedItems,
    });
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof Error
            ? `백엔드 API 연결 실패: ${e.message}`
            : "백엔드 API 연결 실패: VSPHERE_API_URL 확인 필요",
      },
      { status: 502 },
    );
  }
}
