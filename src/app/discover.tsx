import { useRef, useState } from "react";
import { Camera, Search } from "lucide-react";
import { GARMENT_CATALOG, type GarmentItem } from "@/lib/catalog";

// 在本机按低分辨率颜色布局排序，只有逐字节一致时才标记同图。
async function pixels(blob: Blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 24;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0,0,24,24);
  ctx.drawImage(bitmap,0,0,24,24);
  bitmap.close();
  return ctx.getImageData(0,0,24,24).data;
}

export function Discover({selected, choose, upload}: {
  selected: string; choose: (item: GarmentItem)=>void; upload:(file:File)=>void;
}) {
  const [query,setQuery] = useState("");
  const [matches,setMatches] = useState<{item:GarmentItem; exact:boolean}[] | null>(null);
  const [notice,setNotice] = useState("");
  const [file,setFile] = useState<File|null>(null);
  const request = useRef(0);
  function change(value:string) {
    request.current++;
    setQuery(value); setMatches(null); setNotice(""); setFile(null);
  }
  async function find(image:File) {
    change("");
    const id = request.current;
    if(image.size>4*1024*1024 || !["image/jpeg","image/png"].includes(image.type)){
      setNotice("Choose a JPG or PNG up to 4 MB."); return;
    }
    setNotice("Comparing catalog photos…");
    try {
      const target = await pixels(image);
      const bytes = new Uint8Array(await image.arrayBuffer());
      const candidates = await Promise.allSettled(GARMENT_CATALOG.map(async item=>{
        const blob = await (await fetch(item.imagePath)).blob();
        const data = await pixels(blob);
        const distance = data.reduce((sum,v,i)=>sum+Math.abs(v-target[i]),0);
        const exact = blob.size===bytes.length && new Uint8Array(await blob.arrayBuffer()).every((v,i)=>bytes[i]===v);
        return {item,exact,distance};
      }));
      if(request.current!==id) return;
      const ranked = candidates.flatMap(x=>x.status==="fulfilled"?[x.value]:[]);
      if(!ranked.length) throw Error("No available images");
      ranked.sort((a,b)=>Number(b.exact)-Number(a.exact)||a.distance-b.distance);
      setMatches(ranked.slice(0,3)); setFile(image);
      setNotice(ranked[0].exact ? "Identical catalog image found" : "Similar colors & layout · Same style unverified");
    } catch { if(request.current===id) setNotice("Could not compare this image. Try a different photo."); }
  }
  const results = matches ?? GARMENT_CATALOG.filter(item=>{
    const text = [item.title,item.sku,item.keywords,item.category,item.brand,item.fabric].join(" ").toLowerCase();
    return query.toLowerCase().replace(/([红蓝绿黑白灰棕]色)/g," $1 ").trim().split(/\s+/).every(word=>text.includes(word));
  }).map(item=>({item,exact:false}));
  return <div>
    <div className="flex items-center gap-2 rounded-xl border bg-white px-3 focus-within:border-stone-900">
      <Search size={17}/><input type="search" aria-label="Search clothes" placeholder="Search shirts, denim, 连衣裙…" value={query} onChange={e=>change(e.target.value)} className="min-w-0 flex-1 py-3 text-sm outline-none"/>
      <label title="Find by photo" className="cursor-pointer rounded-lg p-2 focus-within:ring-2">
        <Camera size={19}/><input aria-label="Find by photo" className="sr-only" type="file" accept="image/jpeg,image/png" onChange={e=>{const f=e.target.files?.[0]; if(f) void find(f); e.target.value=""}}/>
      </label>
    </div>
    <div className="my-3 flex flex-wrap gap-2 text-xs">
      {["All","Shirts","Dresses","Outerwear","Knit"].map(label=><button key={label} onClick={()=>change(label==="All"?"":label)}
        className={(!notice && (query||"All")===label?"bg-stone-900 text-white":"bg-stone-100")+" rounded-full px-3 py-2"}>{label}</button>)}
    </div>
    <p role="status" className="mb-2 text-xs text-stone-600">{notice || (results.length ? results.length+" styles · Select to try on" : "No matches. Try another category or upload your garment below.")}</p>
    {file && <button className="mb-3 text-sm underline" onClick={()=>upload(file)}>Use uploaded garment instead</button>}
    <div key={query+notice} className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto p-1">
      {results.map(({item,exact})=><button key={item.id} aria-pressed={item.id===selected} onClick={()=>choose(item)} className="rounded-lg border p-1 text-left text-xs aria-pressed:border-teal-800 aria-pressed:ring-1 aria-pressed:ring-teal-800">
        <img alt="" src={item.imagePath} className="aspect-square w-full rounded-md object-contain"/>
        {exact && <b className="text-teal-800">Same image · </b>}{item.title}
        <strong className="block py-1">${item.priceUsd}</strong>
      </button>)}
    </div>
  </div>
}
