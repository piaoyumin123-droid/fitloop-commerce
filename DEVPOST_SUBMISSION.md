# FitLoop Commerce — Devpost Submission Package (HackTheFashion Global ’26)

## Project Title
**FitLoop Commerce**

## Tagline (≤ 120 chars)
AI Virtual Try-On storefront with Before/After fitting mirror, Lookbook comparison & merchant return-reduction ROI.

## Selected Track
**Try-On Commerce**

## Elevator Pitch / Inspiration
Online fashion suffers **24%–35% return rates** because shoppers cannot visualize drape, proportion, or styling before buying—costing SME brands \$14–\$20 per returned parcel and generating millions of tons of avoidable reverse-logistics CO₂. Most virtual try-on demos stop at a single raw image call. We built **FitLoop Commerce** as a complete, merchant-ready storefront experience that pairs **Clothsy AI Virtual Try-On** with an interactive Before/After mirror, multi-outfit Lookbook comparison, and a live Return-Risk & Sustainability ROI calculator.

## What It Does
- **Interactive Virtual Fitting Room**: Shoppers pick a studio model or upload their own full-body photo, select garments from the catalog (or upload any garment with a descriptive title), and drag an interactive **Before/After slider** to inspect fit, drape, and proportion.
- **Multi-Lookbook A/B Comparison**: Save multiple generated looks side by side before choosing a size and adding to bag.
- **Merchant Return-Risk & Carbon Impact Calculator**: Quantifies monthly returns prevented, annual reverse-logistics dollars saved, and annual CO₂ avoided based on store order volume.
- **Responsible AI by Design**: Enforces explicit adult photo consent (`consent: true`), 4 MB file validation, server-only API key isolation, and visible `"AI-generated virtual try-on by Clothsy AI"` disclosure on every rendered output.

## How We Built It (Clothsy AI Integration)
- **Framework**: Next.js 15 (App Router) + TypeScript + Tailwind CSS.
- **Official `clothsy-ai` TypeScript SDK (Server-Side Only)**:
  - `GET /api/account`: Queries Clothsy `/api/v1/account` to display live credit balance without exposing `CLOTHSY_API_KEY`.
  - `POST /api/tryon`: Uploads person and garment images via `clothsy.images.upload(...)`, executes `clothsy.tryons.run({ person, garment, title, consent: true })` with built-in idempotency & polling, and caches results via **SHA-256 content hashing** (`/api/cache/[key]`) so repeat views cost **0 credits** and persist beyond the 24-hour remote TTL.

## Challenges We Ran Into
- Handling runtime-generated try-on cache images cleanly in Next.js production builds (`next start` only indexes static `public/` files at boot) — solved with a dedicated dynamic image route `GET /api/cache/[key]` with immutable cache headers.
- Preventing accidental duplicate credit spend during rapid outfit browsing — solved with deterministic SHA-256 request hashing + idempotent caching.

## Accomplishments That We're Proud Of
- End-to-end **8–10 second** real Clothsy AI virtual try-on generation preserving shopper identity, lighting, and garment texture seamlessly across multiple outerwear and knitwear styles.
- A cohesive editorial e-commerce UI that feels like a real modern fashion storefront rather than a developer prototype.

## What's Next for FitLoop Commerce
- One-click Shopify / WooCommerce storefront widget embed using the same `/api/tryon` backend.
- Full-outfit multi-layering (top + bottom + outerwear) and automated size recommendation calibrated from shopper height & fit feedback.

---

## 2-Minute Demo Video Script (YouTube Public Upload, ≤ 3:00)
1. **0:00 – 0:20 (Hook & Problem)**: Show online fashion return rate pain (24%–35% returns, costly reverse shipping & CO₂). Introduce **FitLoop Commerce** built on **Clothsy AI**.
2. **0:20 – 0:55 (Live Virtual Try-On + Before/After Slider)**: Show the live `Clothsy AI Live · 200 Credits` header badge -> confirm adult consent checkbox -> click **Try On** on the Terracotta Bomber Jacket -> drag the interactive **Before/After slider** to highlight realistic drape, lighting, and `"AI-generated virtual try-on by Clothsy AI"` disclosure.
3. **0:55 – 1:25 (Lookbook A/B Comparison & Zero-Credit Cache)**: Try on the Cropped Selvedge Denim Jacket and Ivory Knit Pullover -> click **Save Look** -> compare all 3 looks side by side in the Lookbook and show `Idempotent Cache Hit (0 Credits)` on repeat views -> click **Add Size M to Bag**.
4. **1:25 – 1:45 (Merchant ROI & Architecture)**: Slide the **Merchant Return-Risk & Carbon Impact Calculator** (e.g., 2,000 orders/mo → \$52,392 annual savings & 18,125 kg CO₂ avoided) and briefly show `src/app/api/tryon/route.ts` highlighting server-only `clothsy-ai` SDK usage.
5. **1:45 – 2:00 (Closing)**: Show GitHub repository (`MIT License`) and live URL. Thank the judges.
