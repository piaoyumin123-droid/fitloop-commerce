# FitLoop Commerce — AI Virtual Try-On & Return-Risk Studio

> Built for **HackTheFashion Global ’26** (**Track 1: Try-On Commerce**)  
> Powered by the **Clothsy AI Virtual Try-On API** (`clothsy-ai` official TypeScript SDK) + Next.js 15 App Router

![FitLoop Commerce Live Virtual Try-On Showcase](./docs/screenshots/fitloop_live_tryon_showcase.png)

---

## [Open FitLoop Commerce](https://fitloop-commerce.vercel.app)

- **Shop without generating an image.** Choose a catalog item and size, add it to the bag, and adjust quantities. Only SKU, size and quantity are saved in browser storage. The demo stops at subtotal.
- **Compare looks.** Select a studio model or upload a permitted adult photo, confirm consent, then choose Try On. Save up to four looks in the current tab. Custom garments are preview-only. Size is a shopping selection and does not change the generated fit.
- **Explore merchant impact.** Adjust monthly orders and try-on adoption. The model applies the item's estimated relative return reduction only to participating orders. Gross logistics savings exclude AI costs. All figures are illustrative.

## The Problem

Online apparel stores suffer **24%–35% return rates** primarily because shoppers cannot visualize fit, drape, and proportion before checkout. Every returned parcel costs merchants \$14–\$20 in reverse logistics and emits ~5–6 kg of unnecessary CO₂.

## What FitLoop Commerce Does

**FitLoop Commerce** goes beyond a basic single API call to deliver a complete, merchant-ready virtual fitting storefront:
1. **Interactive Virtual Fitting Room & Before/After Slider**: Shoppers choose a studio model or upload their own photo, select curated outerwear/knitwear or upload any garment, and drag an interactive Before/After comparison slider.
2. **Production-Grade Server-Side Clothsy AI Integration**:
   - Uses the official **`clothsy-ai`** TypeScript SDK exclusively inside Next.js Server Route Handlers (`/api/tryon`, `/api/account`) — the `CLOTHSY_API_KEY` never touches browser code.
   - **SHA-256 Idempotent Result Cache**: Hashes `(personImage + garmentImage + garmentTitle)` to reuse generated results on writable local storage. Serverless deployments use the remote result URL when disk storage is unavailable. Repeated requests may consume credits.
   - **Responsible AI Compliance**: Enforces explicit adult photo consent (`consent: true`), 4 MB file validation, and visible `"AI-generated virtual try-on by Clothsy AI"` disclosure on every rendered output.
3. **Lookbook A/B Comparison**: Save multiple generated outfits side by side before adding a preferred size to bag.
4. **Merchant Return-Risk & Carbon Impact Calculator**: Translates virtual try-on adoption into concrete monthly returns prevented, annual reverse-logistics dollars saved, and annual CO₂ avoided.

---

## Local Setup

```bash
cp .env.example .env.local
# Set CLOTHSY_API_KEY=clothsy_live_... in .env.local

npm install
npm run dev
```

Open `http://localhost:3001`, confirm the live Clothsy AI credit badge in the header, confirm adult photo consent, and click **Try On**.

## License

Released under the **MIT License** — see [`LICENSE`](./LICENSE).

### Search and fit tools

Search 12 demo styles by category, color, SKU or Chinese keywords. The camera compares local image pixels against the catalog. Only identical files are marked as the same image. Other results are visual suggestions, not verified product IDs. The nine additional catalog images are from [DummyJSON](https://dummyjson.com/products), IDs 83, 85–87, 164–165 and 177–179. Names, prices and impact estimates are illustrative.

Open **My fit** to enter measurements in cm. Example XS limits are 84 cm chest, 68 cm waist and 90 cm hips (dresses only), increasing 6 cm per size. The rotating mannequin is a proportion and pose study. Neither measurements nor poses are sent to the photo-generation API. App-managed disk caching is restricted to presets outside Vercel. Uploaded try-ons use the provider's result URL.
