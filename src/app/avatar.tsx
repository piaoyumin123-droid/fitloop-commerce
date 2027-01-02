import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const joints = ["Left arm","Right arm","Left elbow","Right elbow","Left leg","Right leg","Left knee","Right knee"];
const neutral = [12,12,8,8,0,0,0,0];

export default function Avatar({body}:{body:number[]}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [pose,setPose] = useState(neutral);
  const [failed,setFailed] = useState(false);
  const [height,chest,waist,hips] = body;
  const apply = useRef<(values:number[],reset?:boolean)=>void>(()=>{});
  useEffect(()=>{
    const el=canvas.current!;
    let renderer:T.WebGLRenderer;
    try { renderer=new T.WebGLRenderer({canvas:el,antialias:true}); }
    catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    const scene=new T.Scene();
    scene.background=new T.Color(0xeff3f2);
    const camera=new T.PerspectiveCamera(38,1,1,1200);
    camera.position.set(60,6,Math.max(325,height*1.94));
    const controls=new OrbitControls(camera,el);
    controls.enablePan=false; controls.minDistance=130; controls.maxDistance=550;
    const render=()=>renderer.render(scene,camera);
    controls.addEventListener("change",render);
    const light=new T.DirectionalLight(0xfff6e6,2.3);
    light.position.set(4,7,5);
    scene.add(light,new T.HemisphereLight(0xffffff,0x789792,1.8));
    const skin=new T.MeshStandardMaterial({color:0xc89876,roughness:.75});
    const cloth=new T.MeshStandardMaterial({color:0x236c68,roughness:.85});
    const pants=new T.MeshStandardMaterial({color:0x354454});
    const root=new T.Group(); scene.add(root);
    root.scale.y=height/170;
    const sphere=new T.SphereGeometry(1,32,24);
    function oval(parent:T.Object3D,material:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
      const mesh=new T.Mesh(sphere,material);
      mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);
    }
    // 椭圆横截面近似三围，坐标以厘米为单位。
    const c=chest/5.45,w=waist/5.45,h=hips/5.45;
    const torso=new T.Mesh(new T.LatheGeometry([[0,0],[h,1],[h,8],[w,20],[c,37],[c,48],[6,57],[0,57]].map(([x,y])=>new T.Vector2(x,y)),48),cloth);
    torso.scale.z=.72;root.add(torso);
    oval(root,skin,0,58,0,5,9,5);
    oval(root,skin,0,73,0,8.5,12,9.5);
    oval(root,skin,0,72,9,1.6,2.2,2);
    oval(root,pants,0,0,0,h,11,h*.71);
    const pivots:T.Group[]=[];
    function pivot(i:number,parent:T.Group,x:number,y:number){
      const joint=new T.Group();joint.position.set(x,y,0);parent.add(joint);pivots[i]=joint;return joint;
    }
    for(const i of [0,1]){
      const sign=i===0?1:-1;
      const arm=pivot(i,root,sign*c,47);
      oval(arm,cloth,0,-10,0,5.6,16,6);
      const elbow=pivot(i+2,arm,0,-24);
      oval(elbow,skin,0,-11,0,4,15,4);
      oval(elbow,skin,0,-28,0,3.3,7,4);
      const leg=pivot(i+4,root,sign*h*.48,-3);
      oval(leg,pants,0,-17,0,h*.48,23,9);
      const knee=pivot(i+6,leg,0,-37);
      oval(knee,pants,0,-19,0,5.7,23,6);
      oval(knee,pants,0,-41,4,5,4,11);
    }
    apply.current=(values,reset)=>{
      const rad=T.MathUtils.degToRad;
      for(const i of [0,1]){
        pivots[i].rotation.z=rad(values[i])*(i===0?1:-1);
        pivots[i+2].rotation.x=-rad(values[i+2]);
        pivots[i+4].rotation.x=-rad(values[i+4]);
        pivots[i+6].rotation.x=rad(values[i+6]);
      }
      if(reset)controls.reset();
      render();
    };
    const observer=new ResizeObserver(()=>{
      if(!el.clientWidth)return;
      camera.aspect=el.clientWidth/el.clientHeight;
      camera.fov=2*T.MathUtils.radToDeg(Math.atan(.38/Math.min(1,camera.aspect)));
      camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight,false);render();
    });
    observer.observe(el);
    return ()=>{observer.disconnect();controls.dispose();sphere.dispose();torso.geometry.dispose();
      skin.dispose();cloth.dispose();pants.dispose();renderer.dispose();};
  },[height,chest,waist,hips]);
  useEffect(()=>apply.current(pose),[pose,height,chest,waist,hips]);
  return <div className="mt-4">
    <p className="text-xs">Proportion study only · Drag to rotate 360°, pinch to zoom. The outfit is illustrative.</p>
    <canvas ref={canvas} aria-label="Interactive body model" className="my-3 h-80 w-full rounded-xl"/>
    {failed ? <p>WebGL unavailable. Try another device.</p> : <>
      <div className="grid grid-cols-2 gap-3">{joints.map((name,i)=><label key={name} className="text-xs">{name} · {pose[i]}°
        <input type="range" min={i===4||i===5?-30:0} max={i<2?170:120} value={pose[i]} onChange={e=>setPose(pose.map((v,j)=>i===j?Number(e.target.value):v))} className="block w-full accent-teal-800"/>
      </label>)}</div>
      <button className="mt-3 underline" onClick={()=>{setPose(neutral);apply.current(neutral,true)}}>Reset view & pose</button>
    </>}
  </div>
}
