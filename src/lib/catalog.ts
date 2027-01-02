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
  keywords: string;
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

// 扩展目录的价格和退货参数仅用于演示。
const styles: [number, string, string][] = [[83, "Blue Check Shirt", "蓝色格子衬衫"],
  [85, "Red Plaid Shirt", "红色格子衬衫"],
  [86, "Ocean Floral Shirt", "蓝色印花短袖衬衫"],
  [87, "Sage Check Shirt", "绿色格子衬衫"],
  [164, "Stone Button Dress", "灰色无袖连衣裙"],
  [165, "Mint Bow Dress", "绿色短裙连衣裙"],
  [177, "Floral Evening Dress", "黑色印花长裙连衣裙礼服"],
  [178, "Ruby Evening Dress", "红色长裙连衣裙礼服"],
  [179, "Black Evening Dress", "黑色长裙连衣裙礼服"]];

export const GARMENT_CATALOG: GarmentItem[] = [
  {
    id: "garment-trench",
    keywords: "风衣 外套 夹克 棕色 coat brown",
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
    keywords: "牛仔外套 牛仔夹克 蓝色 蓝牛仔 blue",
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
    keywords: "白色 毛衣 针织衫 上衣 sweater white",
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
  ...styles.map(([id, title, keywords]) => ({
    id: 'style-' + id, sku: 'FL-' + id, keywords, title,
    category: id < 100 ? "Shirts" : "Dresses",
    brand: "Studio collection", priceUsd: id < 100 ? 58 : 98,
    imagePath: '/catalog/style-' + id + '.jpg',
    fabric: "Sample", fitNotes: "Demo sizing · Check measurements before choosing.",
    baselineReturnRatePct: 25, vtonReturnReductionPct: 30,
    returnLogisticsCostUsd: 15, co2PerReturnKg: 5,
    sizes: ["XS", "S", "M", "L", "XL"],
  })),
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
