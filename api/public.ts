import {kget,kset,session} from "./_lib.js";
export default async function handler(req:any,res:any){
 try{
  if(req.method==="POST"){ // anonymous, PII-free usage counters
   const b=req.body&&typeof req.body==="object"?req.body:{},ty=String(b.type);
   if(!["visit","round"].includes(ty))return res.status(204).end();
   const day=new Date().toISOString().slice(0,10),st:any=await kget("stats",{days:{}});st.days=st.days||{};
   const d=(st.days[day]=st.days[day]||{visit:0,round:0,mode:{},category:{},language:{}});d[ty]++;
   if(ty==="round")for(const k of["mode","category","language"]){const v=String(b[k]||"").slice(0,40);if(v)d[k][v]=(d[k][v]||0)+1}
   Object.keys(st.days).sort().slice(0,-60).forEach(k=>delete st.days[k]);await kset("stats",st);return res.status(204).end()}
  res.setHeader("Cache-Control","private, max-age=10");
  let m:any=null;try{if(process.env.EDGE_CONFIG){const{get}=await import("@vercel/edge-config");m=await get("maintenance")}}catch{}
  const kvm=await kget("maintenance",{});m={...(m||kvm),logo:kvm.logo||""};
  const now=Date.now(),t=(x:string)=>x?Date.parse(x):NaN;
  const active=!!m.on||(t(m.scheduleStart)<=now&&now<(t(m.scheduleEnd)||Infinity));
  const[flags,config,ann,log,branding,words,cats,wc,s]=await Promise.all([kget("flags"),kget("config"),kget("announcements"),kget("changelog"),kget("branding"),kget("words"),kget("categories"),kget("wordctl"),session(req)]);
  const live=(a:any)=>a.published&&!(t(a.publishAt)>now)&&!(t(a.expiresAt)<=now);
  return res.json({maintenance:{...m,active},bypass:!!s,flags:flags.items||[],config,branding,announcements:(ann.items||[]).filter(live),changelog:(log.items||[]).filter((x:any)=>x.published!==false),words:words.items||[],categories:cats.items||[],wordctl:wc});
 }catch{return res.status(200).json({})}
}
