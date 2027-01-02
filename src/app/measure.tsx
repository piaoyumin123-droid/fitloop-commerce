import dynamic from "next/dynamic";
import {useState} from "react";
import type {GarmentItem} from "@/lib/catalog";
const Avatar=dynamic(()=>import("./avatar"),{ssr:false,loading:()=> <p>Loading 3D…</p>});
const fields=["Height","Chest","Waist","Hips"];
const low=[130,60,45,60],high=[220,160,160,170];
export function Measure({product,useSize}:{product:GarmentItem|null;useSize:(size:string)=>void}){
  const [values,setValues]=useState(["","","",""]);
  const [show,setShow]=useState(false);
  const body=values.map(Number);
  const valid=body.every((v,i)=>v>=low[i]&&v<=high[i]);
  const [height,chest,waist,hips]=body;
  // 仅根据示例尺码上限推荐，超出范围时不强行匹配。
  const size=product?.sizes.find((_,i)=>chest<=84+6*i && waist<=68+6*i && (product.category!=="Dresses" || hips<=90+6*i));
  return <div className="mt-4 border-t pt-3 text-sm">
    <strong>My measurements · cm</strong>
    <div className="my-2 grid grid-cols-2 gap-2">{fields.map((field,i)=><label className="text-xs" key={field}>{field}
      <input className="mt-1 block w-full rounded-lg border p-2 text-base" type="number" inputMode="decimal" min={low[i]} max={high[i]} step="any" placeholder={low[i]+"–"+high[i]} value={values[i]} onChange={e=>setValues(values.map((v,j)=>i===j?e.target.value:v))}/>
    </label>)}</div>
    <p className="text-xs text-stone-600">Session only. Demo size guide uses chest and waist, plus hips for dresses. Measurements shape the avatar, not the AI photo.</p>
    {valid && product && (size?<button className="my-2 font-semibold text-teal-800 underline" onClick={()=>useSize(size)}>Apply suggested size {size}</button>:<p>No size within the demo chart.</p>)}
    {!valid && values.some(Boolean) && <p>Complete all four fields within range.</p>}
    <div className="mt-2 flex flex-wrap justify-between gap-2">
      <button aria-expanded={show} className="rounded-lg bg-teal-800 px-3 py-2 text-white" onClick={()=>setShow(!show)}>{show?"Close 3D":"360° pose studio"}</button>
      <button onClick={()=>{setValues(["","","",""]);setShow(false)}}>Clear data</button>
    </div>
    {show && <>{!valid && <p>Sample body · 170 cm</p>}<Avatar body={valid?[height,chest,waist,hips]:[170,92,76,98]}/></>}
  </div>
}
