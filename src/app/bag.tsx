import { useEffect, useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { GARMENT_CATALOG } from "@/lib/catalog";

const storageKey = "fitloop.bag.v1";
type Bag = Record<string, number>;

// 仅接受目录中有效的商品与尺码，价格始终从目录读取。
const variants = GARMENT_CATALOG.flatMap(product =>
  product.sizes.map(size => ({ product, size, key: product.sku + ":" + size }))
);

export function useBag() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [bag, setBag] = useState<Bag | null>(null);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    const clean: Bag = {};
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
      for (const { key } of variants) {
        const qty = saved?.[key];
        if (Number.isSafeInteger(qty) && qty > 0 && qty <= 99) clean[key] = qty;
      }
    } catch { setTemporary(true); }
    setBag(clean);
  }, []);
  useEffect(() => {
    if (bag === null) return;
    try { localStorage.setItem(storageKey, JSON.stringify(bag)); }
    catch { setTemporary(true); }
  }, [bag]);

  function adjust(key: string, by: number) {
    setBag(prev => ({ ...prev, [key]: Math.max(0, Math.min(99, (prev?.[key] || 0) + by)) }));
  }
  const open = () => dialog.current?.showModal();
  const close = () => dialog.current?.close();
  const items = variants.filter(({ key }) => bag?.[key]);
  const count = items.reduce((sum, { key }) => sum + bag![key], 0);
  const total = items.reduce((sum, { product, key }) => sum + product.priceUsd * bag![key], 0);
  const panel = (
    <dialog ref={dialog} aria-labelledby="bag-heading" className="m-auto w-[92%] max-w-md rounded-2xl p-5 text-stone-900 shadow-xl backdrop:bg-stone-950/40">
      <div className="flex items-center justify-between">
        <h2 id="bag-heading" className="text-lg font-semibold">Shopping bag ({count})</h2>
        <button onClick={close} aria-label="Close bag" className="p-2"><X size={18}/></button>
      </div>
      {temporary && <p className="text-xs">Storage unavailable. This bag is temporary.</p>}
      {!count && <p className="py-6 text-sm text-stone-600">Your bag is empty. Choose a garment and size to start.</p>}
      {items.map(({ product, size, key }) => (
        <div key={key} className="flex gap-3 border-b py-4 text-sm">
          <img src={product.imagePath} alt="" className="h-24 w-16 rounded-lg object-cover"/>
          <div className="flex-1">
            <h3 className="font-medium">{product.title}</h3>
            <p className="text-xs text-stone-600">Size {size} · ${product.priceUsd} each</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 rounded-lg border">
                <button className="p-2" disabled={bag![key] === 1} aria-label="Decrease quantity" onClick={() => adjust(key,-1)}><Minus size={14}/></button>
                {bag![key]}
                <button className="p-2" disabled={bag![key] === 99} aria-label="Increase quantity" onClick={() => adjust(key,1)}><Plus size={14}/></button>
              </div>
              <button className="text-xs underline" onClick={() => adjust(key,-99)}>Remove</button>
              <strong>${product.priceUsd * bag![key]}</strong>
            </div>
          </div>
        </div>
      ))}
      <div className="flex justify-between py-4 font-semibold" aria-live="polite"><span>Subtotal</span><span>US${total}</span></div>
      <button className="w-full rounded-xl bg-stone-900 py-3 text-sm text-white" onClick={close}>Continue shopping</button>
    </dialog>
  );
  function add(sku: string, size: string) {
    adjust(sku + ":" + size, 1);
    open();
  }
  return { panel, count, add, open };
}
