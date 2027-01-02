import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { Clothsy } from "clothsy-ai";
import { GARMENT_CATALOG, MODEL_PRESETS } from "@/lib/catalog";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB Clothsy limit
const PUBLIC_DIR = path.join(process.cwd(), "public");
const CACHE_META_DIR = path.join(process.cwd(), ".cache", "tryons");
const CACHE_IMG_DIR = path.join(PUBLIC_DIR, "tryon-cache");

function guessContentType(filename: string, fallback = "image/jpeg"): "image/jpeg" | "image/png" {
  return filename.toLowerCase().endsWith(".png") ? "image/png" : (fallback as "image/jpeg" | "image/png");
}

async function resolveImageInput(
  file: File | null,
  presetId: string | null,
  kind: "person" | "garment"
): Promise<{ buffer: Buffer; filename: string; contentType: "image/jpeg" | "image/png" }> {
  if (file && file.size > 0) {
    if (file.size > MAX_BYTES) {
      throw new Error(`${kind} image exceeds 4 MB limit.`);
    }
    const buf = Buffer.from(await file.arrayBuffer());
    const ct = file.type === "image/png" ? "image/png" : "image/jpeg";
    return { buffer: buf, filename: file.name || `${kind}.jpg`, contentType: ct };
  }

  if (!presetId) {
    throw new Error(`Missing ${kind} image or preset selection.`);
  }
  const relPath =
    kind === "person"
      ? MODEL_PRESETS.find((m) => m.id === presetId)?.imagePath
      : GARMENT_CATALOG.find((g) => g.id === presetId)?.imagePath;
  if (!relPath) {
    throw new Error(`Unknown ${kind} preset: ${presetId}`);
  }
  const fullPath = path.join(PUBLIC_DIR, relPath.replace(/^\//, ""));
  const buf = await readFile(fullPath);
  const filename = path.basename(fullPath);
  return { buffer: buf, filename, contentType: guessContentType(filename) };
}

async function fetchCredits(apiKey: string): Promise<number | null> {
  try {
    const r = await fetch("https://api.clothsyai.fabricvton.com/api/v1/account", {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });
    if (!r.ok) return null;
    const d = await r.json();
    return typeof d.credits === "number" ? d.credits : null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  const apiKey = process.env.CLOTHSY_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server CLOTHSY_API_KEY is not configured. Add it to .env.local." },
      { status: 500 }
    );
  }

  try {
    const form = await req.formData();
    const consent = form.get("consent") === "true";
    if (!consent) {
      return NextResponse.json(
        { error: "Explicit adult consent (consent=true) is required before virtual try-on." },
        { status: 400 }
      );
    }

    const personFile = form.get("personFile") as File | null;
    const garmentFile = form.get("garmentFile") as File | null;
    const personPresetId = (form.get("personPresetId") as string | null) || null;
    const garmentPresetId = (form.get("garmentPresetId") as string | null) || null;
    const garmentTitle = ((form.get("garmentTitle") as string | null) || "Fashion garment").trim();
    const forceFresh = form.get("forceFresh") === "true";

    const person = await resolveImageInput(personFile, personPresetId, "person");
    const garment = await resolveImageInput(garmentFile, garmentPresetId, "garment");

    // Deterministic SHA-256 hash protects free hackathon credits from duplicate requests
    const hash = createHash("sha256")
      .update(person.buffer)
      .update(garment.buffer)
      .update(garmentTitle)
      .digest("hex")
      .slice(0, 24);

    // 用户上传的图片及其试穿结果不进入本地公共缓存。
    const cacheable = !personFile && !garmentFile && !process.env.VERCEL;
    if (cacheable && !forceFresh) {
      try {
        const metaRaw = await readFile(path.join(CACHE_META_DIR, `${hash}.json`), "utf-8");
        const meta = JSON.parse(metaRaw);
        const credits = await fetchCredits(apiKey);
        return NextResponse.json({
          ...meta,
          resultUrl: `/api/cache/${hash}`,
          cached: true,
          elapsedMs: Date.now() - startedAt,
          remainingCredits: credits,
        });
      } catch {
        // Cache miss -> proceed to live Clothsy AI API
      }
    }

    const clothsy = new Clothsy({ apiKey });

    // 1. Free server-side image uploads (API key never leaves server)
    const [uploadedPerson, uploadedGarment] = await Promise.all([
      clothsy.images.upload(new Uint8Array(person.buffer), {
        filename: person.filename,
        contentType: person.contentType,
      }),
      clothsy.images.upload(new Uint8Array(garment.buffer), {
        filename: garment.filename,
        contentType: garment.contentType,
      }),
    ]);

    // 2. Run virtual try-on via official SDK (includes Idempotency-Key & polling)
    const tryon = await clothsy.tryons.run({
      person: { imageId: uploadedPerson.id },
      garment: { imageId: uploadedGarment.id },
      title: garmentTitle,
      consent: true,
    });

    if (!tryon.resultUrl) {
      return NextResponse.json(
        { error: "Clothsy AI returned no resultUrl.", status: tryon.status },
        { status: 502 }
      );
    }

    // 3. Persist generated try-on image locally when writable (extends beyond 24h TTL & saves credits)
    let displayUrl = tryon.resultUrl;
    if (cacheable) {
      try {
        const imgRes = await fetch(tryon.resultUrl);
        if (imgRes.ok) {
          const imgBuf = Buffer.from(await imgRes.arrayBuffer());
          await mkdir(CACHE_IMG_DIR, { recursive: true });
          await mkdir(CACHE_META_DIR, { recursive: true });
          await writeFile(path.join(CACHE_IMG_DIR, `${hash}.jpg`), imgBuf);
          displayUrl = `/api/cache/${hash}`;
          await writeFile(
            path.join(CACHE_META_DIR, `${hash}.json`),
            JSON.stringify(
              {
                tryonId: tryon.id,
                cacheKey: hash,
                garmentTitle,
                resultUrl: displayUrl,
                remoteUrl: tryon.resultUrl,
                aiLabel: "AI-generated virtual try-on by Clothsy AI",
                createdAt: new Date().toISOString(),
              },
              null,
              2
            ),
            "utf-8"
          );
        }
      } catch {
        // Serverless read-only FS fallback: use Clothsy CDN URL directly
      }
    }

    const remainingCredits = await fetchCredits(apiKey);
    return NextResponse.json({
      tryonId: tryon.id,
      cacheKey: hash,
      garmentTitle,
      resultUrl: displayUrl,
      remoteUrl: tryon.resultUrl,
      aiLabel: "AI-generated virtual try-on by Clothsy AI",
      cached: false,
      elapsedMs: Date.now() - startedAt,
      remainingCredits,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Virtual try-on failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
