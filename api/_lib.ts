import {createHmac,randomBytes,scryptSync,timingSafeEqual} from "node:crypto";
export const env=(k:string)=>process.env[k]||"";
const H = () => ({
  apikey: env("SUPABASE_SERVICE_KEY"),
  "Content-Type": "application/json"
});

export const kget = async (key: string, def: any = {}) => {
  const r = await fetch(
    `${env("SUPABASE_URL")}/rest/v1/kv?key=eq.${encodeURIComponent(key)}&select=value`,
    { headers: H() }
  );

  if (!r.ok) {
    const detail = await r.text();
    console.error("Supabase read failed:", r.status, detail);
    throw new Error(`Supabase read failed (${r.status})`);
  }

  const j: any = await r.json();
  return Array.isArray(j) && j[0] ? j[0].value : def;
};

export const kset = async (key: string, value: any) => {
  const r = await fetch(`${env("SUPABASE_URL")}/rest/v1/kv`, {
    method: "POST",
    headers: {
      ...H(),
      Prefer: "resolution=merge-duplicates"
    },
    body: JSON.stringify({ key, value })
  });

  if (!r.ok) {
    const detail = await r.text();
    console.error("Supabase write failed:", r.status, detail);
    throw new Error(`Supabase write failed (${r.status})`);
  }
};

// Who may WRITE each key. Everyone signed in may read these keys.
export const W:any={words:["super","content"],wordctl:["super","content"],categories:["super","content"],announcements:["super","content","moderator"],changelog:["super","content"],config:["super"],maintenance:["super"],branding:["super"],flags:["super"]};
export const ROLES=["super","content","moderator","analyst"];
export const ip=(r:any)=>String(r.headers["x-forwarded-for"]||"").split(",")[0].trim();
export const hash=(p:string)=>{const s=randomBytes(16).toString("hex");return s+":"+scryptSync(p,s,64).toString("hex")};
export const check=(p:string,st:string)=>{const[s,x]=st.split(":"),a=Buffer.from(x,"hex"),b=scryptSync(p,s,64);return a.length===b.length&&timingSafeEqual(a,b)};
const sign=(s:string)=>{const k=env("ADMIN_SESSION_SECRET");if(k.length<32)throw new Error("ADMIN_SESSION_SECRET must be 32+ chars");return createHmac("sha256",k).update(s).digest("hex")};
export const newSession=async(a:any,req:any)=>{const sid=randomBytes(24).toString("hex"),all:any=await kget("sessions",{}),now=Date.now();for(const k in all)if(all[k].exp<now)delete all[k];all[sid]={uid:a.id,exp:now+8*36e5,t:now,ip:ip(req),ua:String(req.headers["user-agent"]||"").slice(0,120)};await kset("sessions",all);return sid+"."+sign(sid)};
export const session=async(req:any)=>{const m=/(?:^|; )bi_admin=([^;]+)/.exec(req.headers.cookie||"");if(!m)return null;const[sid,sig]=m[1].split(".");if(!sid||!sig||sig.length!==64||!timingSafeEqual(Buffer.from(sig),Buffer.from(sign(sid))))return null;const all:any=await kget("sessions",{}),s=all[sid];if(!s||s.exp<Date.now())return null;const admin=(await kget("admins",[])).find((a:any)=>a.id===s.uid&&a.active);return admin?{admin,sid}:null};
export const audit=async(a:any,action:string,detail="")=>{const l:any[]=await kget("audit",[]);l.unshift({t:Date.now(),u:a.email,action,detail:detail.slice(0,200)});await kset("audit",l.slice(0,500))};
// Mirrors maintenance settings into Vercel Edge Config (optional; needs EDGE_CONFIG_ID + VERCEL_API_TOKEN).
export const pushEdge=async(v:any)=>{const id=env("EDGE_CONFIG_ID"),t=env("VERCEL_API_TOKEN");if(!id||!t)return;const q=env("VERCEL_TEAM_ID")?`?teamId=${env("VERCEL_TEAM_ID")}`:"";await fetch(`https://api.vercel.com/v1/edge-config/${id}/items${q}`,{method:"PATCH",headers:{Authorization:"Bearer "+t,"Content-Type":"application/json"},body:JSON.stringify({items:[{operation:"upsert",key:"maintenance",value:v}]})})};
