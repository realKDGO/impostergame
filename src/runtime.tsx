import {useEffect,useState,type ReactNode} from "react";
import {localizedCategories} from "./word-data";
import {changelog} from "./App";
import "./maintenance.css";
const safe=(u:string)=>/^(https:\/\/|data:image\/|\/)/.test(u||"")?u:"";
export const parseReturn=(v:any)=>{const t=v?Date.parse(String(v)):NaN;return Number.isFinite(t)?t:null};
export const splitMs=(ms:number)=>{const s=Math.max(0,Math.floor(ms/1000));return{d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60}};
function Countdown({target,preview}:{target:number;preview?:boolean}){
 const[now,setNow]=useState(()=>Date.now());
 useEffect(()=>{
  const tick=()=>{const n=Date.now();setNow(n);if(n>=target&&id)clearInterval(id)};
  let id:any=null;tick();
  if(Date.now()<target){id=setInterval(tick,1000);document.addEventListener("visibilitychange",tick)}
  return()=>{if(id)clearInterval(id);document.removeEventListener("visibilitychange",tick)}
 },[target]);
 if(now>=target)return <div className="mt-done"><p>The wait should be over. Refresh to check.</p><button type="button" className="mt-btn" title={preview?"Preview only":undefined} onClick={()=>{if(!preview)window.location.reload()}}>Refresh</button></div>;
 const t=splitMs(target-now),p=(n:number)=>String(n).padStart(2,"0");
 const u:[string,string][]=[...(t.d>0?[["Days",String(t.d)] as [string,string]]:[]),["Hours",p(t.h)],["Minutes",p(t.m)],["Seconds",p(t.s)]];
 return <div className="mt-cd" role="timer" aria-label="Time until maintenance ends">{u.map(([l,v])=><div className="mt-u" key={l}><b>{v}</b><small>{l}</small></div>)}</div>
}
export function MaintenanceView({m,preview}:{m:any;preview?:boolean}){
 const logo=safe(m.logo);
 const target=parseReturn(m.returnAt);
 return <div style={{minHeight:preview?320:"100vh",background:m.bg||"#090b10",color:"#f6f7f9",display:"grid",placeItems:"center",textAlign:"center",padding:24,borderRadius:preview?16:0,["--mt-ac" as any]:m.accent||"#d9ff5b"}}><div style={{width:"100%",maxWidth:440}}>{logo&&<img src={logo} alt="" width={96} height={96} style={{borderRadius:24,objectFit:"contain"}}/>}<h1 style={{color:m.accent||"#d9ff5b",overflowWrap:"anywhere"}}>{m.title||"We’ll be right back"}</h1><p style={{opacity:.8,lineHeight:1.6,overflowWrap:"anywhere"}}>{m.message||"BLENDIN is undergoing maintenance."}</p>{target!==null&&<><Countdown target={target} preview={preview}/><p className="mt-ret">Expected back: <b>{new Date(target).toLocaleString(undefined,{dateStyle:"full",timeStyle:"short"})}</b></p></>}</div></div>
}
function apply(d:any){
 const L:any[]=localizedCategories;
 // Admin availability controls: inactive categories/words are removed from the pools the game draws from.
 const ctl=d.wordctl||{},offC=ctl.catsOff||{},wo=ctl.words||{};
 const clean=(h:any)=>Array.isArray(h)?h.filter((x:any)=>typeof x==="string"&&x.trim()).map((x:string)=>x.trim().slice(0,60)).slice(0,3):[];
 for(let i=L.length-1;i>=0;i--){const c=L[i];if(offC[c.language+"|"+c.name]){L.splice(i,1);continue}
  c.words=c.words.flatMap((w:any)=>{const o=wo[c.language+"|"+c.name+"|"+w.word];if(!o)return[w];if(o.off)return[];const h=clean(o.hints),nw=typeof o.word==="string"&&o.word.trim()?o.word.trim().slice(0,60):w.word;return[{...w,word:nw,hints:h.length?h:w.hints,meaning:"meaning" in o?(o.meaning||undefined):nw!==w.word?undefined:w.meaning}]});
  if(!c.words.length)L.splice(i,1)}
 (d.categories||[]).forEach((c:any)=>{if(c.name&&!offC[c.language+"|"+c.name]&&!L.some(x=>x.name===c.name&&x.language===c.language))L.push({name:c.name,language:c.language,words:[]})});
 (d.words||[]).filter((w:any)=>w.enabled!==false&&w.word&&w.category&&!offC[w.language+"|"+w.category]).forEach((w:any)=>{let c=L.find(x=>x.name===w.category&&x.language===w.language);if(!c){c={name:w.category,language:w.language,words:[]};L.push(c)}
  if(!c.words.some((x:any)=>x.word.toLowerCase()===w.word.toLowerCase()))c.words.push({word:w.word,hints:w.hints||[],meaning:w.meaning||undefined,language:w.language,difficulty:w.difficulty||"Normal"})});
 (d.changelog||[]).slice().reverse().forEach((r:any)=>{if(!changelog.some((x:any)=>x.version===r.version))changelog.unshift({version:r.version,title:r.title,new:r.new||[],fix:r.fix||[],remove:r.remove||[]})});
 const b=d.branding||{},r=document.documentElement;
 if(b.accent)r.style.setProperty("--violet",b.accent);if(b.accent2)r.style.setProperty("--lime",b.accent2);
 if(b.theme&&!localStorage.getItem("uwp"))r.dataset.theme=b.theme;
 const fav=safe(b.favicon),l=document.querySelector<HTMLLinkElement>('link[rel="icon"]');if(fav&&l){l.href=fav;l.removeAttribute("type")}
 const logo=safe(b.logo).replace(/["\\\n]/g,"");if(logo){const s=document.createElement("style");s.textContent=`.hero-brand-logo,.brand-logo-mark{content:url("${logo}")}`;document.head.appendChild(s)}
 const id=(()=>{try{let v=localStorage.getItem("blendin_bucket");if(!v){v=String(Math.floor(Math.random()*100));localStorage.setItem("blendin_bucket",v)}return +v}catch{return 0}})();
 // Gameplay config + flags for the game: window.__BLENDIN__.config / .flag("key")
 (window as any).__BLENDIN__={config:d.config||{},flag:(k:string,def=false)=>{const f=(d.flags||[]).find((x:any)=>x.key===k);return f?!!f.enabled&&id<(f.rollout??100):def}};
}
const cached=()=>{try{return JSON.parse(localStorage.getItem("blendin_ctl")||"null")}catch{return null}};
export default function Gate({children}:{children:ReactNode}){
 const[d,setD]=useState<any>(null),[hide,setHide]=useState(false),waiting=!!d?.maintenance?.active&&!d?.bypass;
 // While the maintenance screen is up, pick up settings changes (e.g. a cleared return date). Never reloads the page.
 useEffect(()=>{if(!waiting)return;const id=setInterval(()=>fetch("/api/public",{credentials:"include"}).then(r=>r.json()).then(j=>{if(j?.maintenance?.active)setD((x:any)=>({...x,maintenance:j.maintenance}))}).catch(()=>{}),30000);return()=>clearInterval(id)},[waiting]);
 useEffect(()=>{
  (window as any).blendinTrack=(type:string,x:any={})=>fetch("/api/public",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type,...x}),keepalive:true}).catch(()=>{});
  const c=new AbortController(),t=setTimeout(()=>c.abort(),3000);
  fetch("/api/public",{signal:c.signal,credentials:"include"}).then(r=>r.json()).then(j=>{const ok=j&&j.wordctl!==undefined;if(ok)try{localStorage.setItem("blendin_ctl",JSON.stringify({wordctl:j.wordctl,words:j.words,categories:j.categories}))}catch{}try{apply(ok?j:{...j,...(cached()||{})})}catch{}setD(j);(window as any).blendinTrack("visit")}).catch(()=>{const c=cached();if(c)try{apply(c)}catch{}setD({})}).finally(()=>clearTimeout(t));
 },[]);
 if(!d)return null;
 const m=d.maintenance;
 if(m?.active&&!d.bypass)return <MaintenanceView m={m}/>;
 const a=(d.announcements||[])[0],text=a?a.title+(a.body?" — "+a.body:""):d.branding?.banner;
 return <>{m?.active&&<div className="adm-bar">Maintenance is ON — you are viewing as an admin</div>}{text&&!hide&&<div className="adm-bar" onClick={()=>setHide(true)} title="Tap to dismiss">{text}</div>}{children}</>
}
