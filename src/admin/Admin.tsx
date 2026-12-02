import {useEffect,useMemo,useState} from "react";
import {LayoutDashboard,BookOpen,Settings,Wrench,Megaphone,Palette,FlaskConical,Flag,ShieldCheck,Menu,LogOut,FileText,Tags} from "lucide-react";
import {MaintenanceView} from "../runtime";
import {localizedCategories} from "../word-data";
import "./admin.css";
type F={k:string;l?:string;t?:string;o?:string[]};
const uid=()=>Math.random().toString(36).slice(2,10);
const api=async(a:string,d:any={})=>{const r=await fetch("/api/admin",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json","x-admin":"1"},body:JSON.stringify({a,...d})});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||"Request failed");return j};
const DIFF=["Easy","Normal","Hard","Extreme"],LANG=["English","Tagalog"];
const WORD:F[]=[{k:"word",l:"Word"},{k:"tl",l:"Tagalog translation"},{k:"language",t:"sel",o:LANG},{k:"category",l:"Category"},{k:"difficulty",t:"sel",o:DIFF},{k:"hints",l:"Hints (one per line)",t:"list"},{k:"meaning",l:"Definition",t:"area"},{k:"enabled",l:"Enabled",t:"bool"}];
const CAT:F[]=[{k:"name",l:"Name"},{k:"language",t:"sel",o:LANG},{k:"description",t:"area"}];
const ANN:F[]=[{k:"title"},{k:"body",l:"Message",t:"area"},{k:"type",t:"sel",o:["info","warning","success"]},{k:"publishAt",l:"Publish at",t:"date"},{k:"expiresAt",l:"Expires at",t:"date"},{k:"published",t:"bool"}];
const REL:F[]=[{k:"version"},{k:"title"},{k:"date",t:"date"},{k:"new",l:"New (one per line)",t:"list"},{k:"fix",l:"Fixes",t:"list"},{k:"remove",l:"Removed",t:"list"},{k:"published",t:"bool"}];
const FLAG:F[]=[{k:"key"},{k:"note",l:"Description"},{k:"enabled",t:"bool"},{k:"rollout",l:"Rollout % (0-100)",t:"num"}];
const b=(k:string,l:string):F=>({k,l,t:"bool"});
const CFG:F[]=[b("modeClassic","Classic mode"),b("modeUndercover","Undercover mode"),b("roleJester","Jester role"),b("roleGuardian","Guardian role"),b("roleSheriff","Sheriff role"),b("voting","Voting"),b("escapeGuess","Caught-impostor guess"),b("scoring","Scoring"),b("definitions","Word definitions"),b("langEnglish","English"),b("langTagalog","Tagalog"),b("langRandom","Random language"),{k:"clueTimer",l:"Clue timer (sec)",t:"num"},{k:"discussionTimer",l:"Discussion timer (sec)",t:"num"},{k:"minPlayers",t:"num"},{k:"maxPlayers",t:"num"},{k:"pointsWin",l:"Points: win",t:"num"},{k:"pointsImpostor",l:"Points: impostor survives",t:"num"}];
const CFG0:any=Object.fromEntries(CFG.map(f=>[f.k,f.t==="bool"?true:0]));Object.assign(CFG0,{clueTimer:30,discussionTimer:120,minPlayers:3,maxPlayers:15,pointsWin:1,pointsImpostor:2});
const MNT:F[]=[b("on","Maintenance ON"),{k:"title"},{k:"message",t:"area"},{k:"logo",l:"Logo URL (https)"},{k:"bg",l:"Background",t:"color"},{k:"accent",t:"color"},{k:"returnAt",l:"Expected return",t:"date"},{k:"scheduleStart",l:"Scheduled start",t:"date"},{k:"scheduleEnd",l:"Scheduled end",t:"date"}];
const BRD:F[]=[{k:"logo",l:"Logo URL (https)"},{k:"favicon",l:"Favicon URL (https)"},{k:"accent",l:"Accent colour",t:"color"},{k:"accent2",l:"Highlight colour",t:"color"},{k:"theme",l:"Default theme (new visitors)",t:"sel",o:["dark","light"]},{k:"banner",l:"Home banner text"}];
const toL=(v:string)=>v?new Date(new Date(v).getTime()-new Date(v).getTimezoneOffset()*6e4).toISOString().slice(0,16):"";
const fromL=(v:string)=>v?new Date(v).toISOString():"";
const dl=(n:string,t:string,ty:string)=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:ty}));a.download=n;a.click()};
const toCsv=(rows:any[],spec:F[])=>[spec.map(f=>f.k).join(","),...rows.map(r=>spec.map(f=>`"${String(Array.isArray(r[f.k])?r[f.k].join(" | "):r[f.k]??"").replace(/"/g,'""')}"`).join(","))].join("\n");
const parseCsv=(t:string)=>{const rows:string[][]=[];let r:string[]=[],c="",q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'&&t[i+1]==='"'){c+='"';i++}else if(ch==='"')q=false;else c+=ch}else if(ch==='"')q=true;else if(ch===",")r.push(c),c="";else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&t[i+1]==="\n")i++;r.push(c);c="";rows.push(r);r=[]}else c+=ch}if(c||r.length){r.push(c);rows.push(r)}return rows.filter(x=>x.some(Boolean))};
function Fld({f,v,on,ro}:any){const p={disabled:ro};
 if(f.t==="bool")return <label className="sw"><input type="checkbox" checked={!!v} onChange={e=>on(e.target.checked)} {...p}/><i/></label>;
 if(f.t==="sel")return <select value={v??f.o[0]} onChange={e=>on(e.target.value)} {...p}>{f.o.map((o:string)=><option key={o}>{o}</option>)}</select>;
 if(f.t==="area")return <textarea rows={3} value={v||""} onChange={e=>on(e.target.value)} {...p}/>;
 if(f.t==="list")return <textarea rows={4} value={(v||[]).join("\n")} onChange={e=>on(e.target.value.split("\n"))} {...p}/>;
 if(f.t==="num")return <input type="number" value={v??0} onChange={e=>on(+e.target.value)} {...p}/>;
 if(f.t==="date")return <input type="datetime-local" value={toL(v)} onChange={e=>on(fromL(e.target.value))} {...p}/>;
 if(f.t==="color")return <input type="color" value={v||"#8065ff"} onChange={e=>on(e.target.value)} {...p}/>;
 return <input value={v||""} onChange={e=>on(e.target.value)} {...p}/>}
const Form=({spec,v,set,ro}:any)=><div className="fg">{spec.map((f:F)=><div key={f.k} className="fr"><span>{f.l||f.k[0].toUpperCase()+f.k.slice(1)}</span><Fld f={f} v={v[f.k]} on={(x:any)=>set({...v,[f.k]:x})} ro={ro}/></div>)}</div>;
function useKey(key:string,def:any,ui:any){
 const[d,setD]=useState<any>(null);
 useEffect(()=>{api("get",{key}).then(r=>setD({...def,...(r.value||{})})).catch(e=>ui.toast(e.message,1))},[key]);
 const save=async(v:any)=>{try{await api("put",{key,value:v});setD(v);ui.toast("Saved");return true}catch(e:any){ui.toast(e.message,1);return false}};
 return[d,save,setD] as const}
function Settings1({k,title,spec,def,ui,ro,extra}:any){const[d,save,setD]=useKey(k,def,ui);if(!d)return <p>Loading…</p>;
 return <><div className="card"><h2>{title}</h2><Form spec={spec} v={d} set={setD} ro={ro}/><button className="btn" disabled={ro} onClick={()=>save(d)}>Save changes</button>{ro&&<small> Your role has read-only access.</small>}</div>{extra&&extra(d)}</>}
function Coll({k,title,spec,cols,ui,ro,filter,dup}:any){
 const[d,save]=useKey(k,{items:[]},ui),[q,setQ]=useState(""),[fv,setFv]=useState(""),[ed,setEd]=useState<any>(null);
 const items:any[]=d?.items||[];
 const rows=useMemo(()=>items.filter(x=>(!fv||x[filter?.k]===fv)&&JSON.stringify(x).toLowerCase().includes(q.toLowerCase())),[items,q,fv]);
 if(!d)return <p>Loading…</p>;
 const commit=(arr:any[])=>save({...d,items:arr});
 const clean=(x:any)=>{const o={...x};spec.filter((f:F)=>f.t==="list").forEach((f:F)=>{o[f.k]=(o[f.k]||[]).map((s:string)=>s.trim()).filter(Boolean)});return o};
 const submit=async()=>{const x=clean(ed);
  if(dup&&items.some(i=>i.id!==x.id&&dup(i)===dup(x))&&!await ui.confirm("Possible duplicate: "+dup(x)+". Save anyway?"))return;
  const arr=x.id&&items.some(i=>i.id===x.id)?items.map(i=>i.id===x.id?x:i):[...items,{...x,id:uid()}];if(await commit(arr))setEd(null)};
 const del=async(x:any)=>{if(await ui.confirm("Delete this item permanently?"))commit(items.filter(i=>i.id!==x.id))};
 const imp=async(file:File)=>{try{const t=await file.text();let arr:any[];
  if(file.name.endsWith(".json")){const j=JSON.parse(t);arr=Array.isArray(j)?j:j.items}
  else{const[h,...r]=parseCsv(t);arr=r.map(row=>Object.fromEntries(h.map((c,i)=>{const f=spec.find((s:F)=>s.k===c);return[c,f?.t==="list"?(row[i]||"").split("|").map(s=>s.trim()).filter(Boolean):f?.t==="bool"?row[i]==="true":f?.t==="num"?+row[i]:row[i]]})))}
  const fresh=arr.filter(x=>x&&typeof x==="object"&&(!dup||!items.some(i=>dup(i)===dup(x)))).map(x=>({...x,id:uid()}));
  if(await ui.confirm(`Import ${fresh.length} new item(s)? ${arr.length-fresh.length} duplicate/invalid skipped.`))commit([...items,...fresh])}catch{ui.toast("Could not read that file",1)}};
 return <div className="card"><h2>{title} <span className="pill">{items.length}</span></h2>
  <div className="bar"><input placeholder="Search…" value={q} onChange={e=>setQ(e.target.value)}/>
   {filter&&<select value={fv} onChange={e=>setFv(e.target.value)}><option value="">All {filter.k}s</option>{filter.o.map((o:string)=><option key={o}>{o}</option>)}</select>}
   <button className="btn" disabled={ro} onClick={()=>setEd({enabled:true,published:false})}>+ Add</button>
   <button className="btn ghost" onClick={()=>dl(k+".json",JSON.stringify(items,null,2),"application/json")}>Export JSON</button>
   <button className="btn ghost" onClick={()=>dl(k+".csv",toCsv(items,spec),"text/csv")}>Export CSV</button>
   <label className="btn ghost">Import<input type="file" accept=".json,.csv" hidden disabled={ro} onChange={e=>{if(e.target.files?.[0])imp(e.target.files[0]);e.target.value=""}}/></label></div>
  <div className="tw"><table><thead><tr>{cols.map((c:string)=><th key={c}>{c}</th>)}<th/></tr></thead><tbody>{rows.slice(0,300).map(x=><tr key={x.id}>{cols.map((c:string)=><td key={c}>{Array.isArray(x[c])?x[c].join(", "):typeof x[c]==="boolean"?(x[c]?"Yes":"No"):String(x[c]??"")}</td>)}<td><button className="btn sm ghost" disabled={ro} onClick={()=>setEd(x)}>Edit</button> <button className="btn sm red" disabled={ro} onClick={()=>del(x)}>Delete</button></td></tr>)}</tbody></table>{rows.length>300&&<small>Showing 300 of {rows.length}. Refine your search.</small>}</div>
  {ed&&<div className="modal"><div className="mc"><h2>{ed.id?"Edit":"New"} item</h2><Form spec={spec} v={ed} set={setEd}/><div className="acts"><button className="btn" onClick={submit}>Save</button><button className="btn ghost" onClick={()=>setEd(null)}>Cancel</button></div></div></div>}</div>}
function Dash({ui}:any){
 const[s,setS]=useState<any>(null),[m,setM]=useState<any>({}),[lg,setLg]=useState<any[]>([]),[an,setAn]=useState<any>({items:[]});
 useEffect(()=>{api("stats").then(r=>setS(r.stats||{})).catch(e=>ui.toast(e.message,1));api("get",{key:"maintenance"}).then(r=>setM(r.value||{}));api("get",{key:"announcements"}).then(r=>setAn(r.value||{items:[]}));api("logs").then(r=>setLg(r.audit||[])).catch(()=>{})},[]);
 const days=Object.keys(s?.days||{}).sort().slice(-14),sum=(k:string)=>days.reduce((n,d)=>n+(s.days[d][k]||0),0);
 const agg=(k:string)=>{const o:any={};days.forEach(d=>Object.entries(s.days[d][k]||{}).forEach(([n,v]:any)=>{o[n]=(o[n]||0)+v}));return Object.entries(o).sort((a:any,b:any)=>b[1]-a[1]).slice(0,6) as [string,number][]};
 const total=localizedCategories.reduce((n,c)=>n+c.words.length,0),max=Math.max(1,...days.map(d=>s.days[d].visit||0));
 const Top=({t,k}:any)=>{const r=agg(k),mx=Math.max(1,...r.map(x=>x[1]));return <div className="card"><b>{t}</b>{!r.length&&<p><small>No data yet</small></p>}{r.map(([n,v])=><div className="hb" key={n}><span>{n}</span><i style={{width:v/mx*100+"%"}}/><span>{v}</span></div>)}</div>};
 return <><h2>Dashboard</h2>
  <div className="grid"><div className="stat"><small>Visits (14d)</small><b>{s?sum("visit"):"…"}</b></div><div className="stat"><small>Rounds played (14d)</small><b>{s?sum("round"):"…"}</b></div><div className="stat"><small>Words in game</small><b>{total}</b></div><div className="stat"><small>Live announcements</small><b>{(an.items||[]).filter((a:any)=>a.published).length}</b></div>
   <div className="stat"><small>Website status</small><b style={{fontSize:18}}><span className={"dot"+(m.on?" off":"")}/>{m.on?"Maintenance":"Online"}</b></div></div>
  <div className="card"><b>Daily visits</b><svg viewBox="0 0 280 70" width="100%" height="110">{days.map((d,i)=>{const h=(s.days[d].visit||0)/max*56;return <rect key={d} x={i*20+2} y={64-h} width={14} height={h} rx={3} fill="var(--violet)"><title>{d}: {s.days[d].visit||0}</title></rect>})}</svg></div>
  <div className="grid"><Top t="Popular game modes" k="mode"/><Top t="Popular categories" k="category"/><Top t="Languages" k="language"/></div>
  <div className="card"><b>Recent changes</b>{!lg.length&&<p><small>Visible to Super Admin and Analyst.</small></p>}{lg.slice(0,8).map((l,i)=><div key={i}><small>{new Date(l.t).toLocaleString()}</small> · {l.u} · {l.action}</div>)}</div>
  <small>Round stats appear once the game calls <code>window.blendinTrack("round",{"{mode,category,language}"})</code>.</small></>}
function Testing({ui}:any){
 const[w]=useKey("words",{items:[]},ui),[fl,setFl]=useState("all"),[lang,setLang]=useState("English"),[cat,setCat]=useState(""),[n,setN]=useState(5),[imp,setImp]=useState(1),[sim,setSim]=useState<any>(null);
 const all:any[]=useMemo(()=>[...localizedCategories.flatMap(c=>c.words.map((x:any)=>({...x,category:c.name}))),...(w?.items||[]).filter((x:any)=>x.enabled!==false).map((x:any)=>({...x,custom:1}))],[w]);
 const issues=useMemo(()=>{const out:any[]=[],seen=new Map<string,number>(),byCat=new Map<string,Set<string>>();
  const key=(x:any)=>`${x.language}|${x.category}|${String(x.word).toLowerCase()}`;
  all.forEach(x=>{seen.set(key(x),(seen.get(key(x))||0)+1);const c=x.language+"|"+x.category;if(!byCat.has(c))byCat.set(c,new Set());byCat.get(c)!.add(String(x.word).toLowerCase())});
  all.forEach(x=>{const id=`${x.word} (${x.category} / ${x.language})`,wl=String(x.word).toLowerCase(),hs:string[]=(x.hints||[]).filter(Boolean);
   if(seen.get(key(x))!>1)out.push({t:"Duplicate",id});if(hs.length<3)out.push({t:"Incomplete hints",id});if(!x.meaning)out.push({t:"Missing definition",id});
   if(x.custom&&x.language==="English"&&!x.tl)out.push({t:"Missing Tagalog translation",id});
   hs.forEach(h=>{const hl=h.toLowerCase();if(hl.includes(wl)||wl.includes(hl))out.push({t:"Confusing: hint reveals word",id:id+" → "+h});else if(byCat.get(x.language+"|"+x.category)?.has(hl))out.push({t:"Confusing: hint is another word",id:id+" → "+h})});
   if(new Set(hs.map(h=>h.toLowerCase())).size<hs.length)out.push({t:"Confusing: repeated hints",id})});
  return out},[all]);
 const types=[...new Set(issues.map(i=>i.t))],shown=issues.filter(i=>fl==="all"||i.t===fl);
 const run=()=>{const pool=all.filter(x=>x.language===lang&&(!cat||x.category===cat));if(!pool.length)return ui.toast("No words match",1);const word=pool[Math.floor(Math.random()*pool.length)],ids=new Set<number>();while(ids.size<Math.min(imp,n-1))ids.add(Math.floor(Math.random()*n));setSim({word,players:Array.from({length:n},(_,i)=>({name:"Player "+(i+1),imp:ids.has(i)}))})};
 const cats=[...new Set(all.filter(x=>x.language===lang).map(x=>x.category))].sort();
 return <><div className="card"><h2>Round simulator <span className="pill">no stats recorded</span></h2><div className="bar"><select value={lang} onChange={e=>{setLang(e.target.value);setCat("")}}>{LANG.map(l=><option key={l}>{l}</option>)}</select><select value={cat} onChange={e=>setCat(e.target.value)}><option value="">Any category</option>{cats.map(c=><option key={c}>{c}</option>)}</select>
  <input type="number" min={3} max={15} value={n} onChange={e=>setN(Math.max(3,Math.min(15,+e.target.value)))} style={{width:90}}/><input type="number" min={1} max={5} value={imp} onChange={e=>setImp(Math.max(1,+e.target.value))} style={{width:90}}/><button className="btn" onClick={run}>Simulate</button></div>
  {sim&&<div><p>Secret word: <b>{sim.word.word}</b> <span className="pill">{sim.word.category} · {sim.word.difficulty}</span></p><p>Impostor hints: {(sim.word.hints||[]).join(" · ")||"—"}</p><div className="tw"><table><tbody>{sim.players.map((p:any)=><tr key={p.name}><td>{p.name}</td><td>{p.imp?"Impostor (sees hint only)":"Citizen (sees word)"}</td></tr>)}</tbody></table></div></div>}</div>
  <div className="card"><h2>Word quality checker <span className="pill">{issues.length} issues / {all.length} words</span></h2><div className="bar"><select value={fl} onChange={e=>setFl(e.target.value)}><option value="all">All issue types</option>{types.map(t=><option key={t}>{t}</option>)}</select></div>
  <div className="tw"><table><tbody>{shown.slice(0,200).map((i,x)=><tr key={x}><td>{i.t}</td><td>{i.id}</td></tr>)}</tbody></table></div>{shown.length>200&&<small>Showing 200 of {shown.length}.</small>}</div></>}
function Security({me,ui}:any){
 const[tab,setTab]=useState("password"),[users,setUsers]=useState<any[]>([]),[ses,setSes]=useState<any[]>([]),[lg,setLg]=useState<any>({audit:[],logins:[]}),[nu,setNu]=useState<any>({role:"content"}),[pw,setPw]=useState<any>({}),isSuper=me.user.role==="super";
 const run=async(f:()=>Promise<any>,ok?:string)=>{try{await f();if(ok)ui.toast(ok)}catch(e:any){ui.toast(e.message,1)}};
 const U=(d:any)=>run(async()=>setUsers((await api("users",d)).users));
 useEffect(()=>{if(tab==="users"&&isSuper)U({op:"list"});if(tab==="sessions")run(async()=>setSes((await api("sessions")).sessions));if(tab==="logs")run(async()=>setLg(await api("logs")))},[tab]);
 return <><h2>Admin & security</h2><div className="tabs">{["password","sessions",...(isSuper?["users"]:[]),...(isSuper||me.user.role==="analyst"?["logs"]:[])].map(t=><button key={t} className={"btn "+(tab===t?"":"ghost")} onClick={()=>setTab(t)}>{t}</button>)}</div>
 {tab==="password"&&<div className="card"><div className="fg"><div className="fr"><span>Current password</span><input type="password" value={pw.old||""} onChange={e=>setPw({...pw,old:e.target.value})}/></div><div className="fr"><span>New password (10+ chars)</span><input type="password" value={pw.next||""} onChange={e=>setPw({...pw,next:e.target.value})}/></div></div><button className="btn" onClick={()=>run(async()=>{await api("changepw",pw);setPw({})},"Password changed; other sessions signed out")}>Change password</button></div>}
 {tab==="sessions"&&<div className="card"><div className="tw"><table><thead><tr><th>User</th><th>IP</th><th>Device</th><th>Expires</th><th/></tr></thead><tbody>{ses.map(s=><tr key={s.id}><td>{s.user}{s.current&&<span className="pill">this device</span>}</td><td>{s.ip}</td><td>{s.ua}</td><td>{new Date(s.exp).toLocaleString()}</td><td><button className="btn sm red" onClick={async()=>{if(await ui.confirm("Sign this session out?"))run(async()=>setSes((await api("sessions",{revoke:s.id})).sessions),"Session revoked")}}>Revoke</button></td></tr>)}</tbody></table></div></div>}
 {tab==="users"&&<div className="card"><div className="fg">{["email","name","password"].map(k=><div className="fr" key={k}><span>{k}</span><input type={k==="password"?"password":"text"} value={nu[k]||""} onChange={e=>setNu({...nu,[k]:e.target.value})}/></div>)}<div className="fr"><span>Role</span><select value={nu.role} onChange={e=>setNu({...nu,role:e.target.value})}>{["super","content","moderator","analyst"].map(r=><option key={r}>{r}</option>)}</select></div></div><button className="btn" onClick={()=>run(async()=>{await U({op:"create",...nu});setNu({role:"content"})},"User created")}>Add admin</button>
  <div className="tw"><table><thead><tr><th>Email</th><th>Role</th><th>Status</th><th/></tr></thead><tbody>{users.map(u=><tr key={u.id}><td>{u.email}</td><td><select value={u.role} onChange={e=>U({op:"role",id:u.id,role:e.target.value})}>{["super","content","moderator","analyst"].map(r=><option key={r}>{r}</option>)}</select></td><td>{u.active?"Active":"Disabled"}</td><td><button className="btn sm ghost" onClick={()=>U({op:"active",id:u.id,active:!u.active})}>{u.active?"Disable":"Enable"}</button> <button className="btn sm ghost" onClick={()=>{const p=prompt("New password (10+ chars)");if(p)U({op:"reset",id:u.id,password:p})}}>Reset pw</button> <button className="btn sm red" onClick={async()=>{if(await ui.confirm("Delete "+u.email+"?"))U({op:"delete",id:u.id})}}>Delete</button></td></tr>)}</tbody></table></div></div>}
 {tab==="logs"&&<><div className="card"><b>Login monitor</b><div className="tw"><table><tbody>{lg.logins.slice(0,40).map((l:any,i:number)=><tr key={i}><td>{new Date(l.t).toLocaleString()}</td><td>{l.email}</td><td>{l.ok?"✔ success":"✖ failed"}</td><td>{l.ip}</td></tr>)}</tbody></table></div></div><div className="card"><b>Activity log</b><div className="tw"><table><tbody>{lg.audit.slice(0,100).map((l:any,i:number)=><tr key={i}><td>{new Date(l.t).toLocaleString()}</td><td>{l.u}</td><td>{l.action}</td></tr>)}</tbody></table></div></div></>}</>}
const NAV:[string,string,any][]=[["dash","Dashboard",LayoutDashboard],["words","Words",BookOpen],["categories","Categories",Tags],["config","Game config",Settings],["maintenance","Maintenance",Wrench],["announcements","Announcements",Megaphone],["changelog","Changelog",FileText],["branding","Branding",Palette],["testing","Testing & QC",FlaskConical],["flags","Feature flags",Flag],["security","Admin & security",ShieldCheck]];
export default function Admin(){
 const[me,setMe]=useState<any>(undefined),[pg,setPg]=useState("dash"),[col,setCol]=useState(false),[tt,setTt]=useState<any[]>([]),[cf,setCf]=useState<any>(null),[lg,setLg]=useState<any>({});
 const ui=useMemo(()=>({toast:(m:string,bad?:any)=>{const id=uid();setTt(t=>[...t,{id,m,bad}]);setTimeout(()=>setTt(t=>t.filter(x=>x.id!==id)),3500)},confirm:(m:string)=>new Promise<boolean>(r=>setCf({m,r}))}),[]);
 useEffect(()=>{document.title="BLENDIN Admin";const m=document.createElement("meta");m.name="robots";m.content="noindex,nofollow";document.head.appendChild(m);api("me").then(r=>setMe(r)).catch(()=>setMe(null));return()=>m.remove()},[]);
 if(me===undefined)return null;
 const shell=(c:any)=><div className={"adm"+(col?" col":"")}>{c}<div className="toasts">{tt.map(t=><div key={t.id} className={"toast"+(t.bad?" bad":"")}>{t.m}</div>)}</div>{cf&&<div className="modal"><div className="mc"><p>{cf.m}</p><div className="acts"><button className="btn red" onClick={()=>{cf.r(true);setCf(null)}}>Confirm</button><button className="btn ghost" onClick={()=>{cf.r(false);setCf(null)}}>Cancel</button></div></div></div>}</div>;
 if(!me)return shell(<form className="card login" onSubmit={async e=>{e.preventDefault();try{await api("login",lg);setMe(await api("me"))}catch(x:any){ui.toast(x.message,1)}}}><h2>BLENDIN Admin</h2><div className="fr"><span>Email</span><input type="email" autoComplete="username" value={lg.email||""} onChange={e=>setLg({...lg,email:e.target.value})}/></div><br/><div className="fr"><span>Password</span><input type="password" autoComplete="current-password" value={lg.password||""} onChange={e=>setLg({...lg,password:e.target.value})}/></div><br/><button className="btn" style={{width:"100%"}}>Sign in</button></form>);
 const ro=(k:string)=>!me.perm[k];
 const P:any={
  dash:<Dash ui={ui}/>,
  words:<Coll k="words" title="Words" spec={WORD} cols={["word","tl","category","language","difficulty","enabled"]} ui={ui} ro={ro("words")} filter={{k:"language",o:LANG}} dup={(x:any)=>`${x.language}|${x.category}|${String(x.word||"").toLowerCase()}`}/>,
  categories:<Coll k="categories" title="Categories" spec={CAT} cols={["name","language","description"]} ui={ui} ro={ro("categories")} filter={{k:"language",o:LANG}} dup={(x:any)=>`${x.language}|${String(x.name||"").toLowerCase()}`}/>,
  config:<Settings1 k="config" title="Game configuration" spec={CFG} def={CFG0} ui={ui} ro={ro("config")}/>,
  maintenance:<Settings1 k="maintenance" title="Maintenance" spec={MNT} def={{title:"We’ll be right back",bg:"#090b10",accent:"#d9ff5b"}} ui={ui} ro={ro("maintenance")} extra={(d:any)=><div className="card"><b>Live preview</b><p><small>Admins stay signed in and bypass this screen on the public site.</small></p><MaintenanceView m={d} preview/></div>}/>,
  announcements:<Coll k="announcements" title="Announcements" spec={ANN} cols={["title","type","publishAt","expiresAt","published"]} ui={ui} ro={ro("announcements")}/>,
  changelog:<Coll k="changelog" title="Release notes" spec={REL} cols={["version","title","date","published"]} ui={ui} ro={ro("changelog")} dup={(x:any)=>x.version}/>,
  branding:<Settings1 k="branding" title="Appearance & branding" spec={BRD} def={{accent:"#8065ff",accent2:"#d9ff5b",theme:"dark"}} ui={ui} ro={ro("branding")} extra={(d:any)=><div className="card"><b>Preview</b><div style={{display:"flex",gap:14,alignItems:"center",marginTop:10,padding:16,background:"var(--bg)",borderRadius:16}}>{d.logo&&/^(https:|data:image\/)/.test(d.logo)&&<img src={d.logo} width={56} height={56} style={{borderRadius:14}} alt=""/>}<button className="btn" style={{background:d.accent2}}>Play</button><span style={{color:d.accent,fontWeight:800}}>{d.banner||"Home banner text"}</span></div></div>}/>,
  testing:<Testing ui={ui}/>,
  flags:<Coll k="flags" title="Feature flags" spec={FLAG} cols={["key","note","enabled","rollout"]} ui={ui} ro={ro("flags")} dup={(x:any)=>x.key}/>,
  security:<Security me={me} ui={ui}/>};
 return shell(<><aside><h3>BLENDIN</h3>{NAV.map(([id,l,Ic])=><button key={id} className={"nav"+(pg===id?" on":"")} onClick={()=>setPg(id)} title={l}><Ic/><span>{l}</span></button>)}</aside>
  <div className="main"><header><button className="ico" onClick={()=>setCol(!col)} aria-label="Toggle sidebar"><Menu/></button><b>{NAV.find(n=>n[0]===pg)?.[1]}</b><span className="pill">{me.user.role}</span><small>{me.user.email}</small><a className="ico" href="/" title="Open game"><BookOpen/></a><button className="ico" title="Sign out" onClick={async()=>{await api("logout").catch(()=>{});setMe(null)}}><LogOut/></button></header><div className="page">{P[pg]}</div></div></>);
}
