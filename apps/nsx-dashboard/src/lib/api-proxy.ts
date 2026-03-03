import { NextRequest, NextResponse } from "next/server";

const backendBaseUrl = process.env.NSX_API_URL ?? "http://localhost:8082";

export async function proxyGet(path: string) {
  try {
    const res = await fetch(`${backendBaseUrl}${path}`, { cache: "no-store" });
    if (!res.ok) {
      const body = await res.text();
      return new NextResponse(body, {
        status: res.status,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    }
    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Backend API connection failed: check NSX_API_URL" },
      { status: 502 },
    );
  }
}

export async function proxyPost(path: string, body: unknown) {
  try {
    const res = await fetch(`${backendBaseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      return new NextResponse(text, {
        status: res.status,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    }
    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Backend API connection failed: check NSX_API_URL" },
      { status: 502 },
    );
  }
}
