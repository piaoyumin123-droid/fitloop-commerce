"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  Check,
  CheckCircle2,
  Leaf,
  Loader2,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  Upload,
} from "lucide-react";
import { GARMENT_CATALOG, MODEL_PRESETS, computeRetailRoi } from "@/lib/catalog";

interface AccountInfo {
  configured: boolean;
  credits: number | null;
  scope: string | null;
  error?: string;
}

interface TryOnResult {
  tryonId: string;
  cacheKey: string;
  garmentTitle: string;
  resultUrl: string;
  aiLabel: string;
  cached: boolean;
  elapsedMs: number;
  remainingCredits: number | null;
  personPreviewUrl: string;
  garmentSku: string;
  priceUsd: number;
  size: string;
}

export default function FitLoopStudio() {
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string>(MODEL_PRESETS[0].id);
  const [customPersonFile, setCustomPersonFile] = useState<File | null>(null);
  const [customPersonUrl, setCustomPersonUrl] = useState<string>("");

  const [selectedGarmentId, setSelectedGarmentId] = useState<string>(GARMENT_CATALOG[0].id);
  const [customGarmentFile, setCustomGarmentFile] = useState<File | null>(null);
  const [customGarmentUrl, setCustomGarmentUrl] = useState<string>("");
  const [customGarmentTitle, setCustomGarmentTitle] = useState<string>("");

  const [selectedSize, setSelectedSize] = useState<string>("M");
  const [consentChecked, setConsentChecked] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [statusStep, setStatusStep] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");

  const [currentResult, setCurrentResult] = useState<TryOnResult | null>(null);
  const [sliderPos, setSliderPos] = useState<number>(62);
  const [lookbook, setLookbook] = useState<TryOnResult[]>([]);
  const [bagCount, setBagCount] = useState<number>(0);
  const [monthlyOrders, setMonthlyOrders] = useState<number>(2000);

  useEffect(() => {
    fetch("/api/account")
      .then((r) => r.json())
      .then(setAccount)
      .catch(() => setAccount({ configured: false, credits: null, scope: null, error: "Account check failed" }));
  }, []);

  const activeModel = useMemo(
    () => MODEL_PRESETS.find((m) => m.id === selectedModelId) || MODEL_PRESETS[0],
    [selectedModelId]
  );

  const activeGarment = useMemo(
    () => GARMENT_CATALOG.find((g) => g.id === selectedGarmentId) || GARMENT_CATALOG[0],
    [selectedGarmentId]
  );

  const roi = useMemo(() => computeRetailRoi(activeGarment, monthlyOrders), [activeGarment, monthlyOrders]);

  const activePersonPreview = customPersonUrl || activeModel.imagePath;
  const activeGarmentTitle = customGarmentFile
    ? customGarmentTitle.trim() || "Custom fashion garment"
    : activeGarment.title;

  const handlePersonUpload = (file: File | null) => {
    setCustomPersonFile(file);
    setCustomPersonUrl(file ? URL.createObjectURL(file) : "");
  };

  const handleGarmentUpload = (file: File | null) => {
    setCustomGarmentFile(file);
    setCustomGarmentUrl(file ? URL.createObjectURL(file) : "");
  };

  const runTryOn = async () => {
    if (!consentChecked) {
      setErrorMsg("Please confirm adult photo consent before running virtual try-on.");
      return;
    }
    setLoading(true);
    setErrorMsg("");
    setStatusStep("Uploading images securely on server & invoking Clothsy AI...");

    try {
      const fd = new FormData();
      fd.append("consent", "true");
      fd.append("garmentTitle", activeGarmentTitle);

      if (customPersonFile) {
        fd.append("personFile", customPersonFile);
      } else {
        fd.append("personPresetId", activeModel.id);
      }

      if (customGarmentFile) {
        fd.append("garmentFile", customGarmentFile);
      } else {
        fd.append("garmentPresetId", activeGarment.id);
      }

      const res = await fetch("/api/tryon", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Try-on failed (${res.status})`);
      }

      const nextResult: TryOnResult = {
        ...data,
        personPreviewUrl: activePersonPreview,
        garmentSku: customGarmentFile ? "CUSTOM-ITEM" : activeGarment.sku,
        priceUsd: activeGarment.priceUsd,
        size: selectedSize,
      };
      setCurrentResult(nextResult);
      setSliderPos(65);
      if (typeof data.remainingCredits === "number") {
        setAccount((prev) => (prev ? { ...prev, credits: data.remainingCredits } : prev));
      }
      setStatusStep("");
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Unexpected try-on error.");
      setStatusStep("");
    } finally {
      setLoading(false);
    }
  };

  const saveToLookbook = () => {
    if (!currentResult) return;
    setLookbook((prev) =>
      prev.some((x) => x.cacheKey === currentResult.cacheKey) ? prev : [currentResult, ...prev].slice(0, 4)
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900">
      {/* Editorial Top Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-[#FAF8F5]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-900 text-white">
              <Sparkles className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-stone-900">
                FitLoop <span className="font-normal text-stone-500">Commerce</span>
              </h1>
              <p className="text-xs text-stone-500">
                Try-On Commerce · Powered by Clothsy AI Virtual Try-On API
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 font-medium text-emerald-800">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Clothsy AI Live
              {account?.credits !== null && account?.credits !== undefined
                ? ` · ${account.credits} Credits`
                : " · Checking..."}
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 font-medium text-stone-700">
              <Bookmark className="h-3.5 w-3.5" />
              Lookbook ({lookbook.length})
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-stone-900 px-3.5 py-1.5 font-medium text-white">
              <ShoppingBag className="h-3.5 w-3.5" />
              Bag ({bagCount})
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-8 lg:grid-cols-12">
        {/* Left Column: Shopper Photo + Garment Selector */}
        <section className="space-y-6 lg:col-span-5">
          {/* Step 1: Shopper / Model */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">1. Select Model or Upload Your Photo</h2>
              {customPersonFile && (
                <button
                  onClick={() => handlePersonUpload(null)}
                  className="text-xs text-stone-500 underline hover:text-stone-900"
                >
                  Use preset
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {MODEL_PRESETS.map((m) => {
                const active = !customPersonFile && selectedModelId === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      handlePersonUpload(null);
                      setSelectedModelId(m.id);
                    }}
                    className={`overflow-hidden rounded-xl border text-left transition ${
                      active ? "border-stone-900 ring-1 ring-stone-900" : "border-stone-200 hover:border-stone-400"
                    }`}
                  >
                    <img src={m.imagePath} alt={m.name} className="h-36 w-full object-cover object-top" />
                    <div className="p-2.5">
                      <div className="text-xs font-semibold text-stone-900">{m.name}</div>
                      <div className="mt-0.5 text-[11px] text-stone-500">{m.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <label className="mt-3 flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-stone-300 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-600 hover:border-stone-900">
              <span className="flex items-center gap-2">
                <Upload className="h-4 w-4 text-stone-500" />
                {customPersonFile ? customPersonFile.name : "Or upload your own full-body photo (JPG/PNG ≤ 4MB)"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={(e) => handlePersonUpload(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          {/* Step 2: Garment Catalog */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900">2. Choose Garment to Try On</h2>
              {customGarmentFile && (
                <button
                  onClick={() => handleGarmentUpload(null)}
                  className="text-xs text-stone-500 underline hover:text-stone-900"
                >
                  Back to catalog
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {GARMENT_CATALOG.map((g) => {
                const active = !customGarmentFile && selectedGarmentId === g.id;
                return (
                  <button
                    key={g.id}
                    onClick={() => {
                      handleGarmentUpload(null);
                      setSelectedGarmentId(g.id);
                    }}
                    className={`flex w-full items-center gap-3.5 rounded-xl border p-2.5 text-left transition ${
                      active ? "border-stone-900 bg-stone-50 ring-1 ring-stone-900" : "border-stone-200 hover:border-stone-400"
                    }`}
                  >
                    <img src={g.imagePath} alt={g.title} className="h-20 w-16 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-stone-900">{g.title}</span>
                        <span className="text-xs font-bold text-stone-900">${g.priceUsd}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-stone-500">
                        {g.brand} · {g.fabric}
                      </div>
                      <div className="mt-1 text-[11px] text-emerald-700">
                        Est. -{g.vtonReturnReductionPct}% return rate with virtual try-on
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Size pills */}
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs font-medium text-stone-600">Preferred Size</span>
              <div className="flex gap-1.5">
                {activeGarment.sizes.map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setSelectedSize(sz)}
                    className={`h-8 w-9 rounded-lg border text-xs font-semibold transition ${
                      selectedSize === sz
                        ? "border-stone-900 bg-stone-900 text-white"
                        : "border-stone-200 bg-white text-stone-700 hover:border-stone-400"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional custom garment upload */}
            <div className="mt-4 space-y-2 border-t border-stone-100 pt-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-stone-300 bg-stone-50 px-3.5 py-2 text-xs text-stone-600 hover:border-stone-900">
                <span className="flex items-center gap-2">
                  <Upload className="h-4 w-4 text-stone-500" />
                  {customGarmentFile ? customGarmentFile.name : "Or upload custom garment photo (JPG/PNG)"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  className="hidden"
                  onChange={(e) => handleGarmentUpload(e.target.files?.[0] || null)}
                />
              </label>
              {customGarmentFile && (
                <input
                  value={customGarmentTitle}
                  onChange={(e) => setCustomGarmentTitle(e.target.value)}
                  placeholder="Garment title (e.g., Cropped olive utility jacket) — improves Clothsy AI placement"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs focus:border-stone-900 focus:outline-none"
                />
              )}
            </div>
          </div>

          {/* Step 3: Consent & Trigger */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-stone-600">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-stone-900"
              />
              <span>
                <strong className="text-stone-900">Responsible AI Consent:</strong> I confirm the person in the photo is
                an adult who has consented to AI virtual try-on processing (sent as{" "}
                <code className="rounded bg-stone-100 px-1">consent: true</code>).
              </span>
            </label>

            {errorMsg && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {errorMsg}
              </div>
            )}

            <button
              disabled={loading || !consentChecked}
              onClick={runTryOn}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-emerald-400" />}
              {loading ? "Generating Virtual Try-On (~15-30s)..." : `Try On "${activeGarmentTitle}"`}
            </button>

            {statusStep && <p className="mt-2.5 text-center text-xs text-stone-500">{statusStep}</p>}
          </div>
        </section>

        {/* Right Column: Interactive Before/After Mirror, Lookbook & Retail ROI */}
        <section className="space-y-6 lg:col-span-7">
          {/* Interactive Virtual Fitting Mirror */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-stone-900">Interactive Virtual Fitting Room</h2>
                <p className="text-xs text-stone-500">
                  {currentResult
                    ? `Drag slider to compare original photo vs. Clothsy AI output · ${(currentResult.elapsedMs / 1000).toFixed(1)}s`
                    : "Select a garment on the left and click Try On to generate a realistic virtual fitting."}
                </p>
              </div>
              {currentResult && (
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-medium text-stone-600">
                    {currentResult.cached ? "Idempotent Cache Hit (0 Credits)" : "Live Clothsy API (1 Credit)"}
                  </span>
                  <button
                    onClick={saveToLookbook}
                    className="flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-800 hover:border-stone-900"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    Save Look
                  </button>
                  <button
                    onClick={() => setBagCount((c) => c + 1)}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Add Size {currentResult.size} (${currentResult.priceUsd})
                  </button>
                </div>
              )}
            </div>

            {currentResult ? (
              <div className="space-y-3">
                {/* Before / After Slider Container */}
                <div className="relative mx-auto aspect-[3/4] max-h-[560px] w-full max-w-[440px] overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 select-none">
                  {/* Base layer: Original Person */}
                  <img
                    src={currentResult.personPreviewUrl}
                    alt="Original shopper photo"
                    className="h-full w-full object-cover object-top"
                  />
                  {/* Clipped overlay: AI Try-On Result */}
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                  >
                    <img
                      src={currentResult.resultUrl}
                      alt={currentResult.garmentTitle}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  {/* Divider line */}
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.45)]"
                    style={{ left: `${sliderPos}%` }}
                  />
                  {/* Labels */}
                  <span className="absolute left-3 top-3 rounded-full bg-stone-900/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
                    AI Try-On
                  </span>
                  <span className="absolute right-3 top-3 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-medium text-stone-800 backdrop-blur">
                    Original
                  </span>
                  <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-stone-900/80 px-3 py-1 text-[11px] text-emerald-300 backdrop-blur">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {currentResult.aiLabel}
                  </span>
                </div>

                {/* Slider Control */}
                <div className="mx-auto flex max-w-[440px] items-center gap-3 text-xs text-stone-500">
                  <SlidersHorizontal className="h-4 w-4 text-stone-400" />
                  <span>Original</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPos}
                    onChange={(e) => setSliderPos(Number(e.target.value))}
                    className="flex-1 accent-stone-900"
                  />
                  <span>AI Try-On</span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
                  <div className="border-b border-stone-200 px-3 py-2 text-xs font-medium text-stone-600">
                    Selected Shopper
                  </div>
                  <img
                    src={activePersonPreview}
                    alt="Selected shopper"
                    className="h-80 w-full object-cover object-top"
                  />
                </div>
                <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
                  <div className="border-b border-stone-200 px-3 py-2 text-xs font-medium text-stone-600">
                    Selected Garment · ${activeGarment.priceUsd}
                  </div>
                  <img
                    src={customGarmentUrl || activeGarment.imagePath}
                    alt={activeGarmentTitle}
                    className="h-80 w-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Saved Lookbook A/B Comparison */}
          {lookbook.length > 0 && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-stone-900">
                Saved Lookbook Comparison ({lookbook.length})
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {lookbook.map((item) => (
                  <button
                    key={item.cacheKey}
                    onClick={() => setCurrentResult(item)}
                    className="overflow-hidden rounded-xl border border-stone-200 text-left transition hover:border-stone-900"
                  >
                    <img src={item.resultUrl} alt={item.garmentTitle} className="h-44 w-full object-cover object-top" />
                    <div className="p-2">
                      <div className="truncate text-[11px] font-semibold text-stone-900">{item.garmentTitle}</div>
                      <div className="text-[10px] text-stone-500">
                        Size {item.size} · ${item.priceUsd}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Business Impact: Return-Risk & Sustainability ROI Calculator */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  <TrendingDown className="h-4 w-4 text-emerald-700" />
                  Merchant Return-Risk & Carbon Impact Calculator
                </h3>
                <p className="text-xs text-stone-500">
                  Quantifying commercial ROI for <strong className="text-stone-700">{activeGarment.title}</strong>{" "}
                  (baseline return rate {activeGarment.baselineReturnRatePct}% → {roi.projectedReturnRatePct}%).
                </p>
              </div>
              <div className="text-xs font-semibold text-stone-700">
                {monthlyOrders.toLocaleString()} orders/mo
              </div>
            </div>

            <input
              type="range"
              min={500}
              max={10000}
              step={250}
              value={monthlyOrders}
              onChange={(e) => setMonthlyOrders(Number(e.target.value))}
              className="mt-3 w-full accent-stone-900"
            />

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                <div className="text-[11px] uppercase tracking-wider text-stone-500">Returns Prevented / Mo</div>
                <div className="mt-1 text-2xl font-bold text-stone-900">
                  {roi.returnsPrevented.toLocaleString()}
                </div>
                <div className="text-[11px] text-stone-500">Out of {roi.baselineReturns} baseline returns</div>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                <div className="text-[11px] uppercase tracking-wider text-emerald-800">Annual Logistics Saved</div>
                <div className="mt-1 text-2xl font-bold text-emerald-800">
                  ${roi.annualSavingsUsd.toLocaleString()}
                </div>
                <div className="text-[11px] text-emerald-700">${roi.monthlySavingsUsd.toLocaleString()} / month</div>
              </div>
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                <div className="flex items-center gap-1 text-[11px] uppercase tracking-wider text-stone-500">
                  <Leaf className="h-3.5 w-3.5 text-emerald-600" />
                  Annual CO₂ Avoided
                </div>
                <div className="mt-1 text-2xl font-bold text-stone-900">
                  {roi.annualCo2SavedKg.toLocaleString()} kg
                </div>
                <div className="text-[11px] text-stone-500">Reverse shipping & repacking</div>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 text-[11px] text-stone-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Server-side Clothsy API integration · SHA-256 idempotent credit protection · AI content labeling compliant
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
