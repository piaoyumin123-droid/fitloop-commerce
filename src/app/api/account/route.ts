import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const apiKey = process.env.CLOTHSY_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { configured: false, credits: null, scope: null, error: "CLOTHSY_API_KEY not configured on server." },
      { status: 200 }
    );
  }

  try {
    const res = await fetch("https://api.clothsyai.fabricvton.com/api/v1/account", {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json(
        { configured: true, credits: null, scope: null, error: `Clothsy API returned ${res.status}` },
        { status: 200 }
      );
    }
    const data = await res.json();
    return NextResponse.json({
      configured: true,
      credits: data.credits ?? null,
      scope: data.scope ?? "key",
    });
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        credits: null,
        scope: null,
        error: err instanceof Error ? err.message : "Failed to reach Clothsy AI account endpoint.",
      },
      { status: 200 }
    );
  }
}
