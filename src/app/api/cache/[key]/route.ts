import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CACHE_IMG_DIR = path.join(process.cwd(), "public", "tryon-cache");

export async function GET(_req: NextRequest, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params;
  if (!/^[a-f0-9]{16,32}$/i.test(key)) {
    return NextResponse.json({ error: "Invalid cache key" }, { status: 400 });
  }
  try {
    const buf = await readFile(path.join(CACHE_IMG_DIR, `${key}.jpg`));
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Cached image not found" }, { status: 404 });
  }
}
