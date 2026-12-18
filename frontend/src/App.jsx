import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  LayoutDashboard, FileText, Target, MessageCircle, History, Settings,
  Bell, Search, Upload, ArrowUpRight, ArrowRight, CheckCircle2, AlertCircle,
  Sparkles, Menu, X, FileCheck2, TrendingUp, LogOut, Download, Trash2,
  Pencil, Send, ShieldCheck, BookOpen, BarChart3, RefreshCw
} from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import ResumeUpload from "./pages/ResumeUpload";
import "./App.css";

const API = "http://127.0.0.1:8000/api";
const auth = () => ({ Authorization: `Bearer ${localStorage.getItem("resumeaudit_token")}` });
const nav = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Resume Analysis", icon: FileText },
  { label: "Skill Gap", icon: Target },
  { label: "AI Career Assistant", icon: MessageCircle },
  { label: "Analysis History", icon: History },
];

function Empty({ title, text, action, onAction }) {
  return <div className="ra-empty"><div className="ra-empty-icon"><FileText size={25}/></div><h3>{title}</h3><p>{text}</p>{action && <button className="primary-button" onClick={onAction}>{action}</button>}</div>;
}

function Dashboard({ data, loading, onNavigate, onRefresh }) {
  const recent = data?.recent || [];
  const trend = data?.trend || [];
  const average = data?.average_score || 0;
  const cards = [
    ["Total analyses", data?.total_analyses || 0, FileText, "blue"],
    ["Average resume score", `${average}/100`, Target, "purple"],
    ["Skills identified", data?.skills_identified || 0, CheckCircle2, "green"],
    ["Skills to improve", data?.skills_to_improve || 0, AlertCircle, "orange"],
  ];
  return <div className="page-container">
    <section className="welcome-section">
      <div><div className="eyebrow"><Sparkles size={15}/> YOUR CAREER, REIMAGINED</div><h1>Your career workspace</h1><p>Clear insights to help you take your next career step.</p></div>
      <div className="ra-actions"><button className="icon-button" onClick={onRefresh} title="Refresh"><RefreshCw size={16}/></button><button className="primary-button" onClick={()=>onNavigate("Resume Analysis")}><Upload size={18}/> Analyse a resume</button></div>
    </section>
    <section className="stats-grid">{cards.map(([label,value,Icon,color])=><div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><div className={`stat-icon ${color}`}><Icon size={19}/></div></div><div className="stat-value">{value}</div><div className="stat-foot">Based on your saved analyses</div></div>)}</section>
    <section className="content-grid">
      <div className="panel activity-panel"><div className="panel-heading"><div><h2>Analysis activity</h2><p>Your resume score history</p></div><span className="period-label">Saved analyses</span></div>
        {trend.length ? <div className="chart-container"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend}><defs><linearGradient id="scoreGradientLive" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#78a9ed" stopOpacity={0.28}/><stop offset="95%" stopColor="#78a9ed" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#edf1f7" vertical={false}/><XAxis dataKey="date" axisLine={false} tickLine={false}/><YAxis domain={[0,100]} axisLine={false} tickLine={false}/><Tooltip/><Area type="monotone" dataKey="score" stroke="#6d9fe5" fill="url(#scoreGradientLive)" strokeWidth={3}/></AreaChart></ResponsiveContainer></div> : <div className="ra-chart-empty">Your score trend will appear after your first analysis.</div>}
      </div>
      <div className="panel quick-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Keep building your profile</p></div></div>
        {[["Analyse a resume","Upload a PDF for feedback",Upload,"Resume Analysis"],["Explore skill gaps","Find skills to develop",Target,"Skill Gap"],["Ask the career assistant","Get practical guidance",MessageCircle,"AI Career Assistant"]].map(([t,d,I,p])=><button className="quick-action" key={t} onClick={()=>onNavigate(p)}><div className="quick-icon quick-blue"><I size={20}/></div><div><strong>{t}</strong><span>{d}</span></div><ArrowUpRight size={18} className="action-arrow"/></button>)}
      </div>
    </section>
    <section className="panel recent-panel"><div className="panel-heading"><div><h2>Recent analyses</h2><p>Your latest saved resume reviews</p></div><button className="text-button" onClick={()=>onNavigate("Analysis History")}>View history <ArrowRight size={16}/></button></div>
      {loading ? <p className="ra-muted">Loading your data…</p> : recent.length ? <div className="analysis-list">{recent.map(a=><div className="analysis-row" key={a.id}><div className="file-icon"><FileText size={20}/></div><div className="analysis-info"><strong>{a.filename}</strong><span>{a.created_at ? new Date(a.created_at).toLocaleString() : "Saved analysis"}</span></div><div className="analysis-score"><strong>{a.overall_score ?? 0}</strong><span>/100</span></div><button className="row-arrow" onClick={()=>onNavigate("Analysis History")} aria-label="View history"><ArrowUpRight size={18}/></button></div>)}</div> : <Empty title="No analyses yet" text="Upload your first resume to see real scores, skills and recommendations here." action="Analyse a resume" onAction={()=>onNavigate("Resume Analysis")}/>}
    </section>
    <footer className="footer"><span>© 2026 ResumeAudit</span><span>Scores are estimates, not hiring guarantees.</span></footer>
  </div>;
}

function HistoryPage({ items, loading, refresh }) {
  const [busy,setBusy]=useState("");
  async function download(id,name) {
    setBusy(`pdf-${id}`);
    try { const r=await axios.get(`${API}/resumes/reports/${id}`,{headers:auth(),responseType:"blob"}); const url=URL.createObjectURL(r.data); const a=document.createElement("a"); a.href=url; a.download=`ResumeAudit-${name.replace(/[^a-z0-9-_]/gi,"_")}.pdf`; a.click(); URL.revokeObjectURL(url); }
    catch { alert("Could not generate the PDF report. Check that the backend is running."); }
    finally {setBusy("");}
  }
  async function remove(id) {
    if(!confirm("Delete this resume and all its saved analyses? This cannot be undone.")) return;
    setBusy(`del-${id}`);
    try { await axios.delete(`${API}/resumes/${id}`,{headers:auth()}); await refresh(); }
    catch { alert("Could not delete this resume."); }
    finally {setBusy("");}
  }
  async function rename(item) {
    const value=prompt("New resume name:",item.filename);
    if(!value || value.trim()===item.filename) return;
    try { await axios.patch(`${API}/resumes/${item.resume_id}`,{filename:value},{headers:auth()}); await refresh(); }
    catch { alert("Could not rename this resume."); }
  }
  return <div className="page-container"><div className="welcome-section"><div><div className="eyebrow"><History size={15}/> YOUR WORKSPACE</div><h1>Analysis history</h1><p>Review, download and manage your saved resume analyses.</p></div><button className="secondary-button" onClick={refresh}><RefreshCw size={15}/> Refresh</button></div>
    <section className="panel ra-table-panel">{loading ? <p className="ra-muted">Loading history…</p> : !items.length ? <Empty title="Nothing here yet" text="Your saved analyses will appear here after you upload a resume."/> : <div className="ra-history-list">{items.map(item=><div className="ra-history-item" key={item.id}><div className="file-icon"><FileText size={20}/></div><div className="ra-history-main"><strong>{item.filename}</strong><span>{item.created_at ? new Date(item.created_at).toLocaleString() : ""} · Overall {item.overall_score ?? 0}/100 · ATS {item.ats_score ?? 0}/100</span>{item.match_score !== null && item.match_score !== undefined && <small>Job match: {item.match_score}/100</small>}</div><div className="ra-row-actions"><button title="Rename resume" onClick={()=>rename(item)}><Pencil size={16}/></button><button title="Download PDF report" disabled={busy===`pdf-${item.id}`} onClick={()=>download(item.id,item.filename)}><Download size={16}/></button><button title="Delete resume" disabled={busy===`del-${item.id}`} onClick={()=>remove(item.resume_id)}><Trash2 size={16}/></button></div></div>)}</div>}</section>
  </div>;
}

function SkillGap({ items }) {
  const missing=useMemo(()=>{const counts={}; items.forEach(x=>(x.analysis?.job_description_match?.keywords_missing||[]).forEach(s=>counts[s]=(counts[s]||0)+1)); return Object.entries(counts).sort((a,b)=>b[1]-a[1]);},[items]);
  const detected=useMemo(()=>{const s=new Set();items.forEach(x=>Object.values(x.analysis?.skills_found||{}).flat().forEach(v=>s.add(v)));return [...s].sort();},[items]);
  return <div className="page-container"><div className="welcome-section"><div><div className="eyebrow"><Target size={15}/> CAREER DEVELOPMENT</div><h1>Skill gap insights</h1><p>Skills detected in your resumes and skills not detected in your job-description comparisons.</p></div></div>
    <div className="ra-two-col"><section className="panel"><h2>Skills detected</h2><p className="ra-muted">Across your saved resume analyses</p>{detected.length?<div className="ra-chips">{detected.map(s=><span className="ra-chip" key={s}>{s}</span>)}</div>:<p className="ra-muted">Analyse a resume to identify your skills.</p>}</section>
    <section className="panel"><h2>Skills to consider developing</h2><p className="ra-muted">Based only on job descriptions you've compared.</p>{missing.length?<div className="ra-gap-list">{missing.map(([s,n])=><div key={s}><span>{s}</span><small>Missing in {n} comparison{n>1?"s":""}</small></div>)}</div>:<p className="ra-muted">Add job descriptions during resume analysis to see role-specific gaps. Missing means “not detected”, not that you lack the skill.</p>}</section></div>
    <section className="panel ra-roadmap"><div className="ra-section-title"><BookOpen size={19}/><h2>A practical learning loop</h2></div><ol><li>Choose a target role and collect 3–5 relevant job descriptions.</li><li>Identify recurring requirements that genuinely interest you.</li><li>Learn the fundamentals and build a small demonstrable project.</li><li>Update your resume only after you can substantiate the skill.</li></ol></section>
  </div>;
}

function Assistant() {
  const [message,setMessage]=useState("");
  const [messages,setMessages]=useState([{role:"assistant",content:"Hi! I can help with resume structure, ATS-friendly wording, skill development and interview preparation. What are you working on?"}]);
  const [conversationId,setConversationId]=useState(null);
  const [loading,setLoading]=useState(false);
  async function send(e){e.preventDefault();if(!message.trim()||loading)return;const text=message.trim();setMessage("");setMessages(m=>[...m,{role:"user",content:text}]);setLoading(true);try{const r=await axios.post(`${API}/resumes/chat`,{message:text,conversation_id:conversationId},{headers:auth()});setConversationId(r.data.conversation_id);setMessages(m=>[...m,{role:"assistant",content:r.data.reply}]);}catch{setMessages(m=>[...m,{role:"assistant",content:"I couldn't reach the assistant service. Please check that the backend is running and try again."}]);}finally{setLoading(false);}}
  return <div className="page-container"><div className="welcome-section"><div><div className="eyebrow"><MessageCircle size={15}/> CAREER SUPPORT</div><h1>AI Career Assistant</h1><p>Practical guidance for resumes, skills and interviews.</p></div></div><section className="panel ra-chat"><div className="ra-chat-note"><ShieldCheck size={17}/> This starter assistant uses guided responses; connect an LLM provider to enable generative, resume-aware answers.</div><div className="ra-chat-messages">{messages.map((m,i)=><div key={i} className={`ra-chat-message ${m.role}`}>{m.content}</div>)}</div><form className="ra-chat-form" onSubmit={send}><input value={message} onChange={e=>setMessage(e.target.value)} placeholder="Ask about your resume, skills or interviews…" maxLength={2000}/><button className="primary-button" disabled={loading||!message.trim()}><Send size={16}/> Send</button></form></section></div>;
}

function SettingsPage() {
  async function deleteAccount(){if(!confirm("Permanently delete your account, resumes, reports and conversations? This cannot be undone."))return;try{await axios.delete(`${API}/auth/me`,{headers:auth()});localStorage.removeItem("resumeaudit_token");window.location.reload();}catch{alert("Account deletion failed. Please try again.");}}
  return <div className="page-container"><div className="welcome-section"><div><div className="eyebrow"><Settings size={15}/> PREFERENCES</div><h1>Settings & privacy</h1><p>Manage your account and personal data.</p></div></div><section className="panel ra-settings"><div className="ra-section-title"><ShieldCheck size={20}/><h2>Your data</h2></div><p>Resume files and analysis records are associated with your account. You can delete individual resumes from Analysis History or permanently delete your account and associated database records below.</p><button className="ra-danger-button" onClick={deleteAccount}>Delete account and all data</button><small>Account deletion cannot be undone. Download any reports you want to keep first.</small></section></div>;
}

export default function App() {
  const [activePage,setActivePage]=useState("Dashboard");
  const [menuOpen,setMenuOpen]=useState(false);
  const [dashboard,setDashboard]=useState(null);
  const [history,setHistory]=useState([]);
  const [loading,setLoading]=useState(true);
  const refresh=useCallback(async()=>{setLoading(true);try{const [d,h]=await Promise.all([axios.get(`${API}/resumes/dashboard`,{headers:auth()}),axios.get(`${API}/resumes/history`,{headers:auth()})]);setDashboard(d.data);setHistory(h.data.items||[]);}catch(e){console.error(e);}finally{setLoading(false);}},[]);
  useEffect(()=>{refresh();},[refresh]);
  const ActiveIcon=nav.find(n=>n.label===activePage)?.icon||Settings;
  function navigate(page){setActivePage(page);setMenuOpen(false);if(page==="Dashboard"||page==="Analysis History"||page==="Skill Gap")refresh();}
  return <div className="app-shell">
    {menuOpen&&<button className="mobile-overlay" onClick={()=>setMenuOpen(false)} aria-label="Close navigation"/>}
    <aside className={`sidebar ${menuOpen?"sidebar-open":""}`}><div className="brand"><div className="brand-icon"><FileCheck2 size={22}/></div><span>Resume<span className="brand-highlight">Audit</span></span><button className="mobile-close" onClick={()=>setMenuOpen(false)} aria-label="Close menu"><X size={20}/></button></div><div className="workspace-label">WORKSPACE</div><nav className="navigation">{nav.map(({label,icon:Icon})=><button key={label} className={`nav-item ${activePage===label?"nav-active":""}`} onClick={()=>navigate(label)}><Icon size={19}/><span>{label}</span></button>)}</nav><div className="sidebar-bottom"><div className="sidebar-divider"/><button className={`nav-item ${activePage==="Settings"?"nav-active":""}`} onClick={()=>navigate("Settings")}><Settings size={19}/><span>Settings</span></button><div className="profile-card"><div className="avatar">R</div><div className="profile-info"><strong>My Workspace</strong><span>Personal account</span></div><span className="profile-more">···</span></div></div></aside>
    <main className="main-content"><header className="topbar"><div className="topbar-left"><button className="mobile-menu" onClick={()=>setMenuOpen(true)} aria-label="Open menu"><Menu size={22}/></button><div className="breadcrumb">Workspace <span>/</span> {activePage}</div></div><div className="topbar-actions"><div className="topbar-avatar">R</div></div></header>
      {activePage==="Dashboard"&&<Dashboard data={dashboard} loading={loading} onNavigate={navigate} onRefresh={refresh}/>}
      {activePage==="Resume Analysis"&&<ResumeUpload/>}
      {activePage==="Analysis History"&&<HistoryPage items={history} loading={loading} refresh={refresh}/>}
      {activePage==="Skill Gap"&&<SkillGap items={history}/>}
      {activePage==="AI Career Assistant"&&<Assistant/>}
      {activePage==="Settings"&&<SettingsPage/>}
    </main>
  </div>;
}
