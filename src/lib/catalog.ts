export interface ModelPreset {
  id: string;
  name: string;
  subtitle: string;
  imagePath: string; // public relative path
  heightCm: number;
  typicalSize: string;
}

export interface GarmentItem {
  id: string;
  sku: string;
  title: string;
  brand: string;
  category: string;
  priceUsd: number;
  imagePath: string;
  fabric: string;
  fitNotes: string;
  baselineReturnRatePct: number;
  vtonReturnReductionPct: number;
  returnLogisticsCostUsd: number;
  co2PerReturnKg: number;
  sizes: string[];
}

export const MODEL_PRESETS: ModelPreset[] = [
  {
    id: "model-female",
    name: "Ji-yeon (Studio Full-Body)",
    subtitle: "168 cm · Size S/M · Neutral Studio Lighting",
    imagePath: "/catalog/model-female.jpg",
    heightCm: 168,
    typicalSize: "M",
  },
  {
    id: "model-male",
    name: "Daniel (Studio Portrait)",
    subtitle: "180 cm · Size L · Editorial Neutral",
    imagePath: "/catalog/model-male.jpg",
    heightCm: 180,
    typicalSize: "L",
  },
];

export const GARMENT_CATALOG: GarmentItem[] = [
  {
    id: "garment-trench",
    sku: "FL-OUT-101",
    title: "Tailored Wool-Blend Trench Jacket",
    brand: "Seoul Atelier Basics",
    category: "Outerwear",
    priceUsd: 168,
    imagePath: "/catalog/garment-trench.jpg",
    fabric: "70% Recycled Wool · 30% Tencel",
    fitNotes: "Relaxed tailored shoulder; true to size for layering over knitwear.",
    baselineReturnRatePct: 31,
    vtonReturnReductionPct: 38,
    returnLogisticsCostUsd: 18.5,
    co2PerReturnKg: 6.4,
    sizes: ["XS", "S", "M", "L", "XL"],
  },
  {
    id: "garment-denim",
    sku: "FL-DNM-204",
    title: "Cropped Selvedge Denim Trucker Jacket",
    brand: "K-Minimalist Co.",
    category: "Denim Outerwear",
    priceUsd: 124,
    imagePath: "/catalog/garment-denim.jpg",
    fabric: "100% Organic 13oz Indigo Cotton",
    fitNotes: "Boxy cropped silhouette; size up if between sizes.",
    baselineReturnRatePct: 28,
    vtonReturnReductionPct: 35,
    returnLogisticsCostUsd: 16.0,
    co2PerReturnKg: 5.8,
    sizes: ["XS", "S", "M", "L"],
  },
  {
    id: "garment-knit",
    sku: "FL-KNT-309",
    title: "Minimalist Ivory Ribbed Knit Pullover",
    brand: "Haneul Softwear",
    category: "Knitwear",
    priceUsd: 92,
    imagePath: "/catalog/garment-knit.jpg",
    fabric: "85% Combed Cotton · 15% Cashmere",
    fitNotes: "Soft regular drape with ribbed hem; ideal for daily studio wear.",
    baselineReturnRatePct: 24,
    vtonReturnReductionPct: 32,
    returnLogisticsCostUsd: 14.5,
    co2PerReturnKg: 4.9,
    sizes: ["XS", "S", "M", "L", "XL"],
  },
];

export function computeRetailRoi(garment: GarmentItem, monthlyOrders: number, adoptionPct = 100) {
  const baselineReturns = Math.round((monthlyOrders * garment.baselineReturnRatePct) / 100);
  // 只有实际试穿的订单才享受预估退货降幅。
  const reduction = (adoptionPct / 100) * (garment.vtonReturnReductionPct / 100);
  const returnsPrevented = Math.round(baselineReturns * reduction);
  const monthlySavingsUsd = Math.round(returnsPrevented * garment.returnLogisticsCostUsd);
  const annualSavingsUsd = monthlySavingsUsd * 12;
  const annualCo2SavedKg = Math.round(returnsPrevented * garment.co2PerReturnKg * 12);
  const projectedReturnRatePct = Number(
    (garment.baselineReturnRatePct * (1 - reduction)).toFixed(1)
  );
  return {
    baselineReturns,
    returnsPrevented,
    monthlySavingsUsd,
    annualSavingsUsd,
    annualCo2SavedKg,
    projectedReturnRatePct,
  };
}
