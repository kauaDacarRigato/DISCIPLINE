import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Home, CalendarDays, ListChecks, Settings, Plus, ChevronLeft, ChevronRight, Star, Check, MoreHorizontal, X, Printer, LogOut, ArrowUp, ArrowDown, Repeat } from "lucide-react";
import { type Item, type Session, type Snapshot, today, shift, monday, dateLabel, timeLabel, parseTime, readSession, saveSession, request, normalizeSession, freshSession, callbackSession, pkce, googleLogin, loadSnapshot, saveSnapshot, mergeItems, newItem, fetchItems, sendItem, subscribeItems, layoutDay, agendaTime } from "../lib/discipline";
import "../discipline.css";
export const Route=createFileRoute("/")({component:Index,head:()=>({meta:[{title:"DISCIPLINE — Planeje. Execute."},{name:"description",content:"Seu planejador pessoal de tarefas e horários."}]})});
type Tab="Hoje"|"Agenda"|"Tarefas"|"Ajustes";
type Theme="dark"|"light";
const THEME_KEY="discipline.appearance.v1";
function applyTheme(theme:Theme){
 document.documentElement.dataset.disciplineTheme=theme;
 document.querySelector('meta[name="theme-color"]')?.setAttribute("content",theme==="light"?"#f2ecdf":"#101010");
}
function ThemePicker({theme,onThemeChange}:{theme:Theme;onThemeChange:(theme:Theme)=>void}){
 return <section className="d-appearance" aria-label="Aparência"><h2>Aparência</h2><div className="d-theme-options" role="group" aria-label="Tema do aplicativo">
 {([{id:"dark",name:"Dark Vintage",description:"Escuro",colors:["#101010","#1b1b1b","#b49a68"]},{id:"light",name:"Ivory Vintage",description:"Claro · marfim",colors:["#f2ecdf","#faf6ed","#795b32"]}] as const).map(option=><button type="button" key={option.id} className="d-theme-option" aria-pressed={theme===option.id} onClick={()=>onThemeChange(option.id)}>
 <span className="d-theme-sample" style={{background:option.colors[0]}} aria-hidden="true"><span style={{background:option.colors[1],borderColor:option.colors[2]}}><i style={{background:option.colors[2]}}/><i style={{background:option.colors[2]}}/><i style={{background:option.colors[2]}}/></span></span>
 <span className="d-theme-title">{option.name}{theme===option.id&&<Check size={16} aria-hidden="true"/>}</span><small>{option.description}</small>
 </button>)}</div></section>
}

const tabs=[{name:"Hoje",Icon:Home},{name:"Agenda",Icon:CalendarDays},{name:"Tarefas",Icon:ListChecks},{name:"Ajustes",Icon:Settings}] as const;
const weekdays=["SEG","TER","QUA","QUI","SEX","SÁB","DOM"];
function Brand(){return <div className="d-brand"><strong>DISCIPLINE</strong><div className="d-ornament">◆</div></div>}
function Index(){
 const [theme,setTheme]=useState<Theme>("dark");
 useEffect(()=>{let saved:Theme="dark";try{if(localStorage.getItem(THEME_KEY)==="light")saved="light"}catch{/* preference unavailable */}setTheme(saved);applyTheme(saved)},[]);
 function changeTheme(next:Theme){setTheme(next);applyTheme(next);try{localStorage.setItem(THEME_KEY,next)}catch{/* theme still works for this session */}}
 const [session,setSession]=useState<Session|null>(null),[ready,setReady]=useState(false),[recovery,setRecovery]=useState(false),[startupError,setStartupError]=useState("");
 useEffect(()=>{let active=true;(async()=>{try{const result=await callbackSession();if(!active)return;if(result){saveSession(result.session);setSession(result.session);setRecovery(result.recovery);sessionStorage.removeItem("discipline.recovery")}else setSession(readSession())}catch(e){if(active){setStartupError(String(e));setSession(readSession())}}finally{if(active)setReady(true)}})();if("serviceWorker" in navigator&&window.top===window.self)navigator.serviceWorker.register("/discipline-sw.js").catch(()=>{});return()=>{active=false}},[]);
 function login(s:Session){saveSession(s);setSession(s);setRecovery(false)}
 if(!ready)return <main className="d-auth"><Brand/><p>Carregando…</p></main>;
 if(!session||recovery)return <Auth session={session} recovery={recovery} error={startupError} onLogin={login}/>;
 return <Planner key={session.user.id} initial={session} theme={theme} onThemeChange={changeTheme} onLogout={()=>{saveSession(null);setSession(null)}}/>;
}
function Auth({session,recovery,error,onLogin}:{session:Session|null;recovery:boolean;error:string;onLogin:(s:Session)=>void}){
 const [mode,setMode]=useState(recovery?"new":"login"),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[name,setName]=useState(""),[message,setMessage]=useState(error),[busy,setBusy]=useState(false);
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setMessage("");try{
  if(mode==="new"&&session){await request("/auth/v1/user","PUT",{password},session.access_token);onLogin(session)}
  else if(mode==="reset"){sessionStorage.setItem("discipline.recovery","1");const challenge=await pkce();await request("/auth/v1/recover?redirect_to="+encodeURIComponent(location.origin+"/"),"POST",{email,code_challenge:challenge,code_challenge_method:"s256"});setMessage("Confira seu e-mail para redefinir a senha. Abra o link neste mesmo navegador.")}
  else if(mode==="signup"){const challenge=await pkce();const data=await request<Session>("/auth/v1/signup?redirect_to="+encodeURIComponent(location.origin+"/"),"POST",{email,password,data:{name},code_challenge:challenge,code_challenge_method:"s256"});if(data.access_token)onLogin(normalizeSession(data));else{setMode("login");setMessage("Confira seu e-mail para confirmar a conta.")}}
  else onLogin(normalizeSession(await request<Session>("/auth/v1/token?grant_type=password","POST",{email,password})));
 }catch(e){setMessage(e instanceof Error?e.message:"Não foi possível continuar.")}finally{setBusy(false)}}
 return <main className="d-auth"><Brand/><p className="d-motto">Menos planejamento. Mais execução.</p><form className="d-panel d-auth-form" onSubmit={submit}><h1>{mode==="signup"?"Crie sua conta.":mode==="reset"?"Recuperar senha.":mode==="new"?"Nova senha.":"Bem-vindo de volta."}</h1>
 {mode==="signup"&&<label>Nome<input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} required/></label>}
 {mode!=="new"&&<label>E-mail<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>}
 {mode!=="reset"&&<label>Senha<input type="password" autoComplete={mode==="login"?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} required minLength={mode==="login"?1:6}/></label>}
 <button className="d-primary" disabled={busy}>{busy?"Aguarde…":mode==="signup"?"Criar conta":mode==="reset"?"Enviar link":mode==="new"?"Salvar senha":"Entrar"}</button>
 {message&&<p role="status" className="d-message">{message}</p>}
 {mode==="login"&&<><button type="button" onClick={()=>setMode("reset")}>Esqueci minha senha</button><button type="button" className="d-outline" onClick={()=>googleLogin().catch(e=>setMessage(String(e)))}>Entrar com Google</button></>}
 {mode!=="new"&&<button type="button" onClick={()=>{setMode(mode==="login"?"signup":"login");setMessage("")}}>{mode==="login"?"Criar uma conta":"Voltar ao login"}</button>}
 </form></main>
}
function Planner({initial,onLogout,theme,onThemeChange}:{initial:Session;onLogout:()=>void;theme:Theme;onThemeChange:(theme:Theme)=>void}){
 const user=initial.user.id, auth=useRef(initial), data=useRef<Snapshot>({items:[],pending:[]}), busy=useRef(false), again=useRef(false), alive=useRef(true), writeChain=useRef(Promise.resolve());
 const [snapshot,setSnapshot]=useState<Snapshot>({items:[],pending:[]}),[loaded,setLoaded]=useState(false),[error,setError]=useState(""),[tab,setTab]=useState<Tab>("Hoje"),[day,setDay]=useState(today),[current,setCurrent]=useState(today),[draft,setDraft]=useState(""),[edit,setEdit]=useState<Item|null>(null),[modal,setModal]=useState(false),[repeat,setRepeat]=useState("none"),[printType,setPrintType]=useState<"task"|"block"|null>(null),[blankPrint,setBlankPrint]=useState(false);
 const activeDay=tab==="Hoje"?current:day;
 function persist(next:Snapshot){data.current=next;setSnapshot(next);writeChain.current=writeChain.current.catch(()=>{}).then(()=>saveSnapshot(user,next)).catch(()=>{if(alive.current)setError("Não foi possível salvar no dispositivo. Não feche o aplicativo antes de sincronizar.")})}
 function change(items:Item[]){persist({items:mergeItems(data.current.items,items),pending:mergeItems(data.current.pending,items)});void sync()}
 async function sync(){if(!alive.current||!navigator.onLine)return;if(busy.current){again.current=true;return}busy.current=true;again.current=false;let failed=false;try{auth.current=await freshSession(auth.current);while(data.current.pending.length&&alive.current){const item=data.current.pending[0];await sendItem(auth.current,item);if(!alive.current)return;const now=data.current;persist({...now,pending:now.pending.filter(x=>x.id!==item.id||x!==item)})}
 const remote=await fetchItems(auth.current);if(!alive.current)return;persist({items:mergeItems(remote,data.current.pending),pending:data.current.pending});setError(old=>old.startsWith("Falha ao salvar")?"":old);
 }catch(e){failed=true;if(alive.current&&data.current.pending.length&&navigator.onLine)setError("Falha ao salvar na nuvem. As alterações permanecem neste aparelho. "+(e instanceof Error?e.message:""));}finally{busy.current=false;if(alive.current&&!failed&&(again.current||data.current.pending.length))void sync()}}
 useEffect(()=>{
  alive.current=true;let disposed=false,started=false;let stop=()=>{};let retry:number|undefined;
  const onOnline=()=>{setCurrent(today());if(started)void sync()};
  const startRealtime=()=>{stop();stop=subscribeItems(user,async()=>{auth.current=await freshSession(auth.current);return auth.current},()=>{if(!disposed&&started)void sync()})};
  const init=async()=>{try{const s=await loadSnapshot(user);if(disposed)return;data.current=s;setSnapshot(s)}catch{if(!disposed)setError("Armazenamento local indisponível.")}if(disposed)return;setLoaded(true);started=true;startRealtime();void sync()};
  void init();
  const onVisibility=()=>{if(document.visibilityState==="visible")onOnline()};
  const onReconnect=()=>{if(started){startRealtime();onOnline()}};
  // Retries only unsent changes, never polls the remote data in normal operation.
  retry=window.setInterval(()=>{setCurrent(today());if(started&&data.current.pending.length&&navigator.onLine)void sync()},15000);
  window.addEventListener("online",onReconnect);window.addEventListener("focus",onOnline);document.addEventListener("visibilitychange",onVisibility);
  return()=>{disposed=true;alive.current=false;stop();clearInterval(retry);window.removeEventListener("online",onReconnect);window.removeEventListener("focus",onOnline);document.removeEventListener("visibilitychange",onVisibility)};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[user]);
 const all=snapshot.items.filter(x=>!x.deleted);const tasks=all.filter(x=>x.kind==="task"&&x.day===activeDay).sort((a,b)=>a.position-b.position);
 const blocks=all.filter(x=>x.kind==="block"&&x.day===activeDay).sort((a,b)=>(a.start_min||0)-(b.start_min||0));
 const week=Array.from({length:7},(_,i)=>shift(monday(activeDay),i));
 const done=tasks.filter(x=>x.completed).length;
 function addTask(e:FormEvent){e.preventDefault();if(!draft.trim()||!loaded)return;change([newItem(user,activeDay,draft,"task")]);setDraft("")}
 function priority(slot:number){const found=tasks.find(x=>x.priority===slot);if(found){setEdit(found);setModal(true)}else{setEdit(newItem(user,activeDay,"","task",{priority:slot}));setRepeat("none");setModal(true)}}
 function openBlock(d:string,min=540,end=min+60){setEdit(newItem(user,d,"","block",{start_min:min,end_min:end}));setRepeat("none");setModal(true)}
 function openEdit(item:Item){setEdit({...item});setRepeat("none");setModal(true)}
 function saveEdit(e:FormEvent){e.preventDefault();if(!edit?.title.trim())return;const item={...edit,title:edit.title.trim()};if(item.kind==="block"){const end=(item.end_min??0)%1440;const start=item.start_min??0;item.end_min=end<=start?end+1440:end;}
 const occupied=all.some(x=>x.id!==item.id&&x.day===item.day&&x.kind==="task"&&item.priority!==null&&x.priority===item.priority);
 if(occupied){setError("Essa prioridade já está ocupada.");return}
 const updates=[item];if(repeat!=="none"){const step=repeat==="daily"?1:7;const count=repeat==="daily"?6:4;for(let i=1;i<=count;i++){const date=shift(item.day,step*i);if(all.some(x=>x.day===date&&x.kind===item.kind&&(x.title===item.title||(item.priority!==null&&x.priority===item.priority))))continue;updates.push({...item,id:crypto.randomUUID(),day:date,completed:false})}}
 change(updates);setModal(false);setEdit(null)}
 function copyWeek(){const source=all.filter(x=>x.day>=week[0]&&x.day<=week[6]);const copies=source.filter(x=>!all.some(y=>y.day===shift(x.day,7)&&y.kind===x.kind&&(y.title===x.title||(x.priority!==null&&y.priority===x.priority)))).map(x=>({...x,id:crypto.randomUUID(),day:shift(x.day,7),completed:false}));if(copies.length)change(copies);setDay(shift(week[0],7))}
 function moveTask(item:Item,delta:number){const common=tasks.filter(x=>x.priority===null);const i=common.findIndex(x=>x.id===item.id);const other=common[i+delta];if(other)change([{...item,position:other.position},{...other,position:item.position}])}
 function taskRow(item:Item){return <div key={item.id} className="d-task"><button className={"d-check "+(item.completed?"checked":"")} aria-label={item.completed?"Desmarcar "+item.title:"Concluir "+item.title} onClick={()=>change([{...item,completed:!item.completed}])}>{item.completed&&<Check size={17}/>}</button><span className={item.completed?"d-done":""}>{item.title}</span><button className="d-icon" aria-label={"Editar "+item.title} onClick={()=>openEdit(item)}><MoreHorizontal size={19}/></button></div>}
 function dayPicker(){return <div className="d-week"><div className="d-week-head"><button className="d-icon" aria-label="Semana anterior" onClick={()=>setDay(shift(day,-7))}><ChevronLeft/></button><span>{week[0].split("-").reverse().join("/")} — {week[6].split("-").reverse().join("/")}</span><button className="d-icon" aria-label="Próxima semana" onClick={()=>setDay(shift(day,7))}><ChevronRight/></button></div><div className="d-days">{week.map((d,i)=><button key={d} className={d===activeDay?"selected":""} onClick={()=>setDay(d)}><small>{weekdays[i]}</small><strong>{Number(d.slice(-2))}</strong></button>)}</div></div>}
 function tasksView(){return <><div className="d-progress-label"><span>PROGRESSO DIÁRIO</span><strong>{done}/{tasks.length}</strong></div><div className="d-progress"><div style={{width:(tasks.length?done/tasks.length*100:0)+"%"}}/></div><section className="d-panel"><div className="d-section-label"><Star size={15}/> AS 3 PRIORIDADES <span>{tasks.filter(x=>x.priority&&x.completed).length}/3</span></div>{[1,2,3].map(slot=>{const item=tasks.find(x=>x.priority===slot);return item?taskRow(item):<button key={slot} className="d-empty-priority" onClick={()=>priority(slot)}><span>0{slot}</span><Plus size={17}/> Adicionar prioridade</button>})}</section><section><div className="d-section-label muted">DEMAIS TAREFAS</div>{tasks.filter(x=>!x.priority).map(taskRow)}<form className="d-add" onSubmit={addTask}><input aria-label="Nova tarefa" placeholder="Adicionar tarefa…" value={draft} onChange={e=>setDraft(e.target.value)} maxLength={200}/><button className="d-primary" aria-label="Adicionar tarefa" disabled={!draft.trim()||!loaded}><Plus/></button></form></section></>}
 function agendaDay(d:string){
  const {blocks:placed,free}=layoutDay(all,d);
  return <div className="d-timeline">
    <div className="d-timeline-labels">{Array.from({length:24},(_,h)=><div key={h}>{timeLabel(h*60)}</div>)}</div>
    <div className="d-timeline-track">
      {Array.from({length:24},(_,h)=><div className="d-timeline-rule" key={h} style={{top:(h/24*100)+"%"}}/>)}
      {free.map(gap=><button key={gap.start} className="d-timeline-free" aria-label={"Adicionar atividade às "+timeLabel(gap.start)} style={{top:gap.start/1440*100+"%",height:(gap.end-gap.start)/1440*100+"%"}} onClick={()=>{openBlock(d,gap.start,Math.min(gap.end,gap.start+60))}}>{gap.end-gap.start>=20&&<Plus size={14}/>}</button>)}
      {placed.map(({item,start,end,lane,lanes})=><button key={item.id} className="d-timeline-block" aria-label={item.title+", "+agendaTime(start)+" até "+agendaTime(end)} title={item.title+" · "+agendaTime(start)+"–"+agendaTime(end)} style={{top:start/1440*100+"%",height:(end-start)/1440*100+"%",left:lane/lanes*100+"%",width:100/lanes+"%"}} onClick={()=>openEdit(item)}>{end-start>=40&&<small>{agendaTime(start)}–{agendaTime(end)}{item.day===d&&(item.end_min??0)>1440?" (+1)":""}</small>}<span>{item.title}</span></button>)}
    </div>
  </div>
 }
 async function logout(){if(data.current.pending.length){setError("Ainda há alterações não enviadas. Conecte-se à internet antes de sair.");return}try{await request("/auth/v1/logout","POST",undefined,auth.current.access_token)}catch{ /* local logout */ }onLogout()}
 function print(kind:"task"|"block",blank:boolean){setPrintType(kind);setBlankPrint(blank);setTimeout(()=>window.print(),100)}
 if(!loaded)return <main className="d-auth"><Brand/><p>Preparando sua semana…</p></main>;
 return <><div className="d-app"><aside className="d-nav"><Brand/><nav>{tabs.map(({name,Icon})=><button key={name} aria-current={tab===name?"page":undefined} onClick={()=>{setTab(name);setDraft("");if(name==="Hoje")setDay(current)}}><Icon size={22}/><span>{name}</span></button>)}</nav><span className="d-nav-caption">TEMPUS FUGIT</span></aside><main className="d-main"><header className="d-top"><span>DISCIPLINE</span></header><div className="d-heading"><small>{dateLabel(activeDay)}</small>{tab!=="Hoje"&&<h1>{tab==="Agenda"?"Minha agenda.":tab==="Tarefas"?"Minhas tarefas.":"Ajustes."}</h1>}<p className={tab==="Hoje"?"d-featured-motto":undefined}>{tab==="Hoje"?"Movido pelo medo de ser comum.":tab==="Agenda"?"Cada hora tem seu propósito.":tab==="Tarefas"?"Faça o que importa.":"Uma conta. Todos os dispositivos."}</p></div>
 {error&&<div role="alert" className="d-message">{error} <button onClick={()=>{setError("");void sync()}}>Tentar novamente</button></div>}
 {(tab==="Agenda"||tab==="Tarefas")&&dayPicker()}
 {(tab==="Hoje"||tab==="Tarefas")&&tasksView()}
 {tab==="Hoje"&&<section className="d-next"><div className="d-section-label muted">HORÁRIOS DE HOJE <button className="d-icon" aria-label="Adicionar horário" onClick={()=>openBlock(activeDay)}><Plus size={18}/></button></div>{blocks.length===0?<p className="d-muted">Nenhuma atividade planejada.</p>:blocks.map(b=><button key={b.id} className="d-next-row" onClick={()=>openEdit(b)}><strong>{timeLabel(b.start_min??0)}</strong><span>{b.title}</span><small>{timeLabel(b.end_min??0)}</small></button>)}</section>}
 {tab==="Agenda"&&<><div className="d-agenda-actions"><button className="d-outline" onClick={copyWeek}><Repeat size={16}/> Copiar semana</button><button className="d-primary" onClick={()=>openBlock(activeDay)}><Plus size={18}/> Horário</button></div><div className="d-mobile-agenda">{agendaDay(activeDay)}</div><div className="d-desktop-agenda">{week.map((d,i)=><section key={d}><h3>{weekdays[i]} {Number(d.slice(-2))}</h3>{agendaDay(d)}</section>)}</div></>}
 {tab==="Ajustes"&&<div className="d-panel d-settings"><p>{initial.user.email}</p><ThemePicker theme={theme} onThemeChange={onThemeChange}/><button onClick={()=>print("block",false)}><Printer size={18}/> Imprimir agenda semanal</button><button onClick={()=>print("task",false)}><Printer size={18}/> Imprimir tarefas semanais</button><button onClick={()=>print("block",true)}><Printer size={18}/> Agenda em branco</button><button onClick={()=>print("task",true)}><Printer size={18}/> Tarefas em branco</button><p className="d-muted">Instalação: no iPhone, abra no Safari e use Compartilhar → Adicionar à Tela de Início. No Android, use o menu do Chrome → Instalar aplicativo.</p><button onClick={()=>void logout()}><LogOut size={18}/> Sair da conta</button></div>}
 </main></div>{modal&&edit&&<div className="d-overlay" onClick={()=>setModal(false)}><form className="d-modal" role="dialog" aria-modal="true" aria-label="Editar atividade" onClick={e=>e.stopPropagation()} onSubmit={saveEdit}><div className="d-modal-heading"><h2>{edit.kind==="task"?"Tarefa":"Horário"}</h2><button type="button" className="d-icon" aria-label="Fechar" onClick={()=>setModal(false)}><X/></button></div><label>{edit.kind==="task"?"O que precisa fazer?":"Atividade"}<input autoFocus required maxLength={200} value={edit.title} onChange={e=>setEdit({...edit,title:e.target.value})}/></label><label>Dia<input type="date" required value={edit.day} onChange={e=>setEdit({...edit,day:e.target.value})}/></label>{edit.kind==="task"?<label>Prioridade<select value={edit.priority??""} onChange={e=>setEdit({...edit,priority:e.target.value?Number(e.target.value):null})}><option value="">Comum</option>{[1,2,3].map(n=><option key={n} value={n}>Prioridade {n}</option>)}</select></label>:<div className="d-time-fields"><label>Início<input type="time" required value={timeLabel(edit.start_min??0)} onChange={e=>setEdit({...edit,start_min:parseTime(e.target.value)})}/></label><label>Fim<input type="time" required value={timeLabel(edit.end_min??0)} onChange={e=>setEdit({...edit,end_min:parseTime(e.target.value)})}/></label></div>}<label>Repetir<select value={repeat} onChange={e=>setRepeat(e.target.value)}><option value="none">Não repetir</option><option value="daily">Próximos 6 dias</option><option value="weekly">Próximas 4 semanas</option></select></label><button className="d-primary">Salvar</button>{all.some(x=>x.id===edit.id)&&<div className="d-edit-actions">{edit.kind==="task"&&<><button type="button" onClick={()=>{change([{...edit,day:shift(edit.day,1),priority:null}]);setModal(false)}}>Mover para amanhã</button>{!edit.priority&&<><button type="button" aria-label="Subir tarefa" onClick={()=>{moveTask(edit,-1);setModal(false)}}><ArrowUp size={18}/></button><button type="button" aria-label="Descer tarefa" onClick={()=>{moveTask(edit,1);setModal(false)}}><ArrowDown size={18}/></button></>}</>}<button type="button" className="d-danger" onClick={()=>{change([{...edit,deleted:true}]);setModal(false)}}>Excluir</button></div>}</form></div>}
 {printType&&<div className="d-print"><h1>{printType==="task"?"Minhas Tarefas Semanais":"Minha Semana"}</h1><p>{week[0]} — {week[6]}</p>{printType==="task"?<div className="d-print-tasks">{week.map((d,i)=><section key={d}><h2>{weekdays[i]}</h2>{Array.from({length:10},(_,j)=>{const list=all.filter(x=>x.kind==="task"&&x.day===d);const t=j<3?list.find(x=>x.priority===j+1):list.filter(x=>!x.priority).sort((a,b)=>a.position-b.position)[j-3];return <div key={j} className={j<3?"priority":""}>□ {j<3?j+1+". ":""}{!blankPrint&&t?.title}</div>})}</section>)}</div>:<table><thead><tr><th>Hora</th>{weekdays.map(w=><th key={w}>{w}</th>)}</tr></thead><tbody>{Array.from({length:24},(_,h)=><tr key={h}><th>{timeLabel(h*60)}</th>{week.map(d=><td key={d}>{!blankPrint&&all.filter(x=>x.kind==="block"&&x.day===d&&Math.floor((x.start_min??0)/60)===h).map(x=>x.title).join(" / ")}</td>)}</tr>)}</tbody></table>}</div>}</>
}
