export type Item = { id: string; user_id: string; kind: "task"|"block"; title: string; day: string; priority: number|null; completed: boolean; position: number; start_min: number|null; end_min: number|null; deleted: boolean };
export type Session = { access_token: string; refresh_token: string; expires_at: number; user: {id:string;email?:string;user_metadata?:{name?:string}} };
const URL = import.meta.env.VITE_SUPABASE_URL || "https://ggltwgafglkwynuoonoi.supabase.co";
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_hLCH0lHROePTPU3b7vjvNA_WQYCnAnx";
const SESSION = "discipline.session.v1";
export const dateKey = (d:Date) => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
export const shift = (day:string,n:number) => {const d=new Date(day+"T12:00:00");d.setDate(d.getDate()+n);return dateKey(d)};
export const today = () => dateKey(new Date());
export const monday = (day:string) => shift(day,-((new Date(day+"T12:00:00").getDay()+6)%7));
export const timeLabel = (min:number) => String(Math.floor((min%1440)/60)).padStart(2,"0")+":"+String(min%60).padStart(2,"0");
export const parseTime = (s:string) => {const [h,m]=s.split(":").map(Number);return h*60+m};
export const dateLabel=(day:string)=>new Date(day+"T12:00:00").toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"});
export function readSession():Session|null {try{return JSON.parse(localStorage.getItem(SESSION)||"null")}catch{return null}}
export function saveSession(s:Session|null){if(s)localStorage.setItem(SESSION,JSON.stringify(s));else localStorage.removeItem(SESSION)}
export async function request<T>(path:string,method="GET",body?:unknown,token?:string,prefer?:string):Promise<T>{
 const response=await fetch(URL+path,{method,headers:{apikey:KEY,"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{}),...(prefer?{Prefer:prefer}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const data=await response.json().catch(()=>null);
 if(!response.ok)throw new Error(data?.msg||data?.message||data?.error_description||data?.error||"Falha na comunicação ("+response.status+")");
 return data as T;
}
export function normalizeSession(s:Session & {expires_in?:number}):Session {return {...s,expires_at:s.expires_at||Math.floor(Date.now()/1000)+(s.expires_in||3600)}}
let refreshing:Promise<Session>|null=null;
export async function freshSession(s:Session):Promise<Session>{
 if(s.expires_at>Date.now()/1000+90)return s;
 if(!refreshing)refreshing=(async()=>{const latest=readSession();if(latest?.user.id===s.user.id&&latest.expires_at>Date.now()/1000+90)return latest;
 const next=normalizeSession(await request<Session>("/auth/v1/token?grant_type=refresh_token","POST",{refresh_token:latest?.user.id===s.user.id?latest.refresh_token:s.refresh_token}));
 if(readSession()?.user.id===s.user.id)saveSession(next);return next})().finally(()=>{refreshing=null});
 return refreshing;
}
export async function pkce(){const bytes=crypto.getRandomValues(new Uint8Array(32));const encode=(a:Uint8Array)=>btoa(String.fromCharCode(...a)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=/g,"");const verifier=encode(bytes);const challenge=encode(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier))));sessionStorage.setItem("discipline.pkce",verifier);return challenge}
export async function googleLogin(){const challenge=await pkce();location.assign(URL+"/auth/v1/authorize?provider=google&redirect_to="+encodeURIComponent(location.origin+"/")+"&code_challenge="+challenge+"&code_challenge_method=s256")}
export async function callbackSession():Promise<{session:Session;recovery:boolean}|null>{
 const params=new URLSearchParams(location.search);const hash=new URLSearchParams(location.hash.slice(1));const code=params.get("code");const verifier=sessionStorage.getItem("discipline.pkce");
 if(code&&verifier){const s=normalizeSession(await request<Session>("/auth/v1/token?grant_type=pkce","POST",{auth_code:code,code_verifier:verifier}));sessionStorage.removeItem("discipline.pkce");history.replaceState(null,"",location.pathname);return {session:s,recovery:params.get("type")==="recovery"||sessionStorage.getItem("discipline.recovery")==="1"}}
 if(hash.get("access_token")&&hash.get("refresh_token")){const token=hash.get("access_token")!;const user=await request<Session["user"]>("/auth/v1/user","GET",undefined,token);history.replaceState(null,"",location.pathname);return {session:{access_token:token,refresh_token:hash.get("refresh_token")!,expires_at:Number(hash.get("expires_at")||Math.floor(Date.now()/1000)+3600),user},recovery:hash.get("type")==="recovery"}}
 return null;
}
export type Snapshot={items:Item[];pending:Item[]};
function db():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open("discipline-v1",1);r.onupgradeneeded=()=>r.result.createObjectStore("accounts");r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
export async function loadSnapshot(user:string):Promise<Snapshot>{const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction("accounts","readonly");const r=tx.objectStore("accounts").get(user);r.onsuccess=()=>resolve(r.result||{items:[],pending:[]});r.onerror=()=>reject(r.error);tx.oncomplete=()=>d.close()})}
export async function saveSnapshot(user:string,s:Snapshot):Promise<void>{const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction("accounts","readwrite");tx.objectStore("accounts").put(s,user);tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>{d.close();reject(tx.error)}})}
export const mergeItems=(items:Item[],updates:Item[])=>Array.from(new Map([...items,...updates].map(x=>[x.id,x])).values());
export function newItem(user:string,day:string,title:string,kind:Item["kind"],extra:Partial<Item>={}):Item{return {id:crypto.randomUUID(),user_id:user,kind,title:title.trim(),day,priority:null,completed:false,position:Date.now()%2147483647,start_min:null,end_min:null,deleted:false,...extra}}
export async function fetchItems(s:Session):Promise<Item[]>{const all:Item[]=[];for(let offset=0;;offset+=500){const rows=await request<Item[]>("/rest/v1/discipline_items?select=id,user_id,kind,title,day,priority,completed,position,start_min,end_min,deleted&order=id&offset="+offset+"&limit=500","GET",undefined,s.access_token);all.push(...rows);if(rows.length<500)return all}}
export async function sendItem(s:Session,item:Item){await request("/rest/v1/discipline_items?on_conflict=id","POST",item,s.access_token,"resolution=merge-duplicates,return=minimal")}
