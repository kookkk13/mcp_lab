import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
  try {
    const { rows } = await pool.query(
      "SELECT id, name, status FROM users ORDER BY name",
    );
    return NextResponse.json({ users: rows });
  } catch {
    return NextResponse.json(
      { error: "사용자 목록 조회 실패" },
      { status: 500 },
    );
  }
}
