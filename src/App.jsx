import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, BookOpen, Bookmark, Check, ChevronDown, Compass, FileText,
  GraduationCap, Heart, Home, Layers3, Menu, PlayCircle, Plus, Search,
  Settings, ShieldCheck, Sparkles, UploadCloud, UserRound, Users, X
} from "lucide-react";
import AuthModal from "./components/AuthModal.jsx";
import { isSupabaseConfigured, supabase } from "./lib/supabase.js";

const resources = [
  { id: 1, title: "The Foundations of Web Development", type: "Course", category: "Technology", creator: "Axion Learning", description: "A practical path through HTML, CSS and JavaScript for curious beginners.", level: "Beginner", likes: 128, color: "violet", icon: "code" },
  { id: 2, title: "Physics: Motion & Forces", type: "Notes", category: "Science", creator: "StudyLab", description: "Clear revision notes, worked examples and quick concept checks.", level: "School", likes: 94, color: "blue", icon: "physics" },
  { id: 3, title: "Design Thinking Starter Kit", type: "PDF", category: "Design", creator: "Makers Club", description: "A compact workbook for turning observations into useful ideas.", level: "All levels", likes: 76, color: "orange", icon: "design" },
  { id: 4, title: "Build Your First Python Project", type: "Video", category: "Technology", creator: "CodeWithA", description: "Learn by making a small, real project from the first line of code.", level: "Beginner", likes: 211, color: "green", icon: "python" },
  { id: 5, title: "Better Study Systems", type: "Course", category: "Productivity", creator: "Focus Foundry", description: "Plan focused sessions, review actively and make learning stick.", level: "All levels", likes: 163, color: "pink", icon: "study" },
  { id: 6, title: "Algebra Quick Reference", type: "Notes", category: "Mathematics", creator: "Math Corner", description: "A friendly reference for common algebra rules and examples.", level: "School", likes: 58, color: "cyan", icon: "math" }
];

const categories = ["All", "Technology", "Science", "Design", "Mathematics", "Productivity"];
const nav = [
  { id: "Home", icon: Home }, { id: "Discover", icon: Compass },
  { id: "Create", icon: Plus }, { id: "Profile", icon: UserRound }, { id: "About", icon: Layers3 }
];

function App() {
  const [page, setPage] = useState("Home");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState([]);
  const [liked, setLiked] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showPublish, setShowPublish] = useState(false);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ title: "", type: "Notes", description: "", link: "" });
  const [session, setSession] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  const filtered = useMemo(() => resources.filter(item =>
    (category === "All" || item.category === category) &&
    (page !== "Profile" || saved.includes(item.id)) &&
    [item.title, item.creator, item.description, item.category].join(" ").toLowerCase().includes(query.toLowerCase())
  ), [category, query, page, saved]);

  const toggle = (list, setList, id) => setList(list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
  const go = (id) => { setPage(id); setQuery(""); setCategory("All"); setMobileOpen(false); };
  const submit = (e) => {
    e.preventDefault();
    setNotice("Your draft is ready. Connect publishing and storage services to submit it online.");
    setShowPublish(false);
    setForm({ title: "", type: "Notes", description: "", link: "" });
  };

  return <div className="app-shell">
    <aside className={mobileOpen ? "sidebar open" : "sidebar"}>
      <div className="brand"><div className="brand-mark">E</div><div><strong>EduEarn</strong><span>BY AXION CO.</span></div><button className="mobile-close icon-btn" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map(({id, icon: Icon}) => <button key={id} className={page === id ? "nav-item active" : "nav-item"} onClick={() => go(id)}><Icon size={18}/><span>{id}</span>{id === "Create" && <span className="nav-plus">+</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="creator-card"><div className="creator-spark"><Sparkles size={17}/></div><strong>Have something to share?</strong><p>Turn what you know into something others can learn from.</p><button onClick={() => go("Create")}>Start creating <ArrowRight size={14}/></button></div><div className="sidebar-foot"><ShieldCheck size={14}/> Built for curious minds</div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><button className="mobile-menu icon-btn" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{page}</b></div><div className="top-actions"><div className="search-box"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search anything..." aria-label="Search resources"/><kbd>⌘ K</kbd></div>{session?.user ? <button className="avatar" onClick={() => go("Profile")} aria-label="Open profile">{(session.user.user_metadata?.display_name || session.user.email || "U").slice(0,1).toUpperCase()}</button> : <button className="auth-top-btn" onClick={() => setAuthOpen(true)}>Sign in</button>}</div></header>
      <div className="page-content">
        {page === "Home" && <><section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/> THE LEARNING COMMUNITY</div><h1>Learn something.<br/><em>Make something.</em></h1><p>A place to discover knowledge, share what you create, and grow together.</p><div className="hero-actions"><button className="primary-btn" onClick={() => go("Discover")}>Explore learning <ArrowRight size={16}/></button><button className="text-btn" onClick={() => go("Create")}>Become a creator</button></div></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-tile tile-book"><BookOpen size={27}/><span>LEARN</span></div><div className="hero-tile tile-play"><PlayCircle size={30}/></div><div className="hero-tile tile-spark"><Sparkles size={25}/></div><div className="hero-center"><GraduationCap size={48}/></div><div className="floating-note">Ideas grow here <span>✳</span></div></div><div className="hero-index">01 <span>—</span> 05</div></section><section className="stats-row"><div><strong>Open learning</strong><span>Knowledge for everyone</span></div><div><strong>Creator-first</strong><span>Make your work matter</span></div><div><strong>One community</strong><span>Learn and grow together</span></div></section><ResourceSection items={resources.slice(0,3)} saved={saved} liked={liked} onSave={id => toggle(saved,setSaved,id)} onLike={id => toggle(liked,setLiked,id)} onDiscover={() => go("Discover")} title="Picked for curious minds" subtitle="A few places to start your next learning journey."/></>}
        {page === "Discover" && <><PageHeading eyebrow="THE LIBRARY" title="Find your next" italic="aha moment." description="Explore courses, notes, videos and useful resources shared by the community."/><div className="filter-row">{categories.map(c => <button key={c} onClick={() => setCategory(c)} className={category === c ? "filter-chip selected" : "filter-chip"}>{c}</button>)}</div><ResourceSection items={filtered} saved={saved} liked={liked} onSave={id => toggle(saved,setSaved,id)} onLike={id => toggle(liked,setLiked,id)} title="Explore resources" subtitle={filtered.length + " resources to explore"} empty="No resources match that search. Try another keyword or category."/></>}
        {page === "Create" && <><PageHeading eyebrow="YOUR CREATOR SPACE" title="Your ideas deserve" italic="an audience." description="Share what you know. Start with a resource link and build your creator presence over time."/><div className="create-grid"><div className="create-panel"><div className="panel-icon"><UploadCloud/></div><h3>Publish a resource</h3><p>Share notes, a course, a video or a useful learning link with the community.</p><button className="primary-btn" onClick={() => session?.user ? setShowPublish(true) : setAuthOpen(true)}>Create a draft <ArrowRight size={16}/></button></div><div className="create-panel muted-panel"><div className="panel-icon"><GraduationCap/></div><h3>Grow as a creator</h3><p>Build a thoughtful library, connect with learners and track your progress.</p><button className="outline-btn" onClick={() => setNotice("Creator analytics will be available after accounts and publishing are connected.")}>View creator guide <ArrowRight size={15}/></button></div></div><div className="creator-note"><Sparkles size={18}/><div><strong>Start simple, grow steadily.</strong><p>For this first version, publishing is a local draft experience. Online accounts, moderation, storage and creator payouts will be added in later stages.</p></div></div></>}
        {page === "Profile" && <><PageHeading eyebrow="YOUR SPACE" title="A little library" italic="of your own." description="Resources you have saved for later."/><ResourceSection items={filtered} saved={saved} liked={liked} onSave={id => toggle(saved,setSaved,id)} onLike={id => toggle(liked,setLiked,id)} title="Saved resources" subtitle={saved.length + " saved"} empty="Nothing saved yet. Explore the library and bookmark something useful."/></>}
        {page === "About" && <><PageHeading eyebrow="WHY WE'RE HERE" title="Knowledge moves" italic="everyone forward." description="EduEarn is an Axion Co. project built around a simple idea: learning and creating should belong together."/><div className="about-grid"><div><span className="about-number">01</span><h3>Learn openly</h3><p>Discover useful educational resources and follow your curiosity.</p></div><div><span className="about-number">02</span><h3>Create generously</h3><p>Share original work and help someone else understand something new.</p></div><div><span className="about-number">03</span><h3>Grow together</h3><p>Build a community where contribution, trust and quality matter.</p></div></div><div className="about-footer"><strong>EduEarn</strong><span>Presented by Axion Co.</span><span>Learning is the beginning.</span></div></>}
      </div>
      <footer className="page-footer"><span>© 2026 Axion Co. · EduEarn</span><span>Learn <i>·</i> Create <i>·</i> Grow</span></footer>
    </main>
    {showPublish && <div className="modal-backdrop" onClick={() => setShowPublish(false)}><form className="publish-modal" onSubmit={submit} onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">NEW CONTRIBUTION</span><h2>Create a resource draft</h2></div><button type="button" className="icon-btn" onClick={() => setShowPublish(false)}><X/></button></div><label>Resource title<input required value={form.title} onChange={e => setForm({...form,title:e.target.value})} placeholder="Give your resource a clear title"/></label><label>Type<select value={form.type} onChange={e => setForm({...form,type:e.target.value})}><option>Notes</option><option>Course</option><option>Video</option><option>PDF</option></select></label><label>Description<textarea required rows="3" value={form.description} onChange={e => setForm({...form,description:e.target.value})} placeholder="What will learners get from this?"/></label><label>Resource link<input type="url" required value={form.link} onChange={e => setForm({...form,link:e.target.value})} placeholder="https://..."/></label><button className="primary-btn full-btn" type="submit">Save draft <ArrowRight size={16}/></button><p className="modal-disclaimer">This saves a draft in the current interface only. It is not uploaded or published online.</p></form></div>}
    {authOpen && <AuthModal onClose={() => setAuthOpen(false)} onSignedIn={nextSession => setSession(nextSession)}/>}{notice && <div className="toast"><Check size={17}/>{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15}/></button></div>}
  </div>;
}

function PageHeading({eyebrow,title,italic,description}) {
  return <section className="page-heading"><div className="eyebrow">{eyebrow}</div><h1>{title}<br/><em>{italic}</em></h1><p>{description}</p></section>;
}
function ResourceSection({items,saved,liked,onSave,onLike,onDiscover,title,subtitle,empty}) {
  return <section className="resource-section"><div className="section-heading"><div><h2>{title}</h2><p>{subtitle}</p></div>{onDiscover && <button className="text-btn" onClick={onDiscover}>View all <ArrowRight size={15}/></button>}</div>{items.length ? <div className="resource-grid">{items.map(item => <article className="resource-card" key={item.id}><div className={"resource-cover "+item.color}><div className="cover-top"><span>{item.type}</span><button onClick={() => onSave(item.id)} aria-label="Save resource" className={saved.includes(item.id) ? "saved icon-btn" : "icon-btn"}><Bookmark size={17} fill={saved.includes(item.id) ? "currentColor" : "none"}/></button></div><div className="cover-symbol">{item.type === "Course" ? <GraduationCap/> : item.type === "Video" ? <PlayCircle/> : <FileText/>}</div><span className="cover-category">{item.category.toUpperCase()}</span></div><div className="resource-info"><div className="creator-line"><span className="creator-avatar">{item.creator.slice(0,1)}</span>{item.creator}<span className="resource-level">{item.level}</span></div><h3>{item.title}</h3><p>{item.description}</p><div className="resource-bottom"><span><Users size={14}/>{item.type} · Community pick</span><button onClick={() => onLike(item.id)} className={liked.includes(item.id) ? "liked like-btn" : "like-btn"}><Heart size={15} fill={liked.includes(item.id) ? "currentColor" : "none"}/>{item.likes + (liked.includes(item.id) ? 1 : 0)}</button></div></div></article>)}</div> : <div className="empty-state"><Search size={24}/><strong>{empty || "No resources found."}</strong><span>Try changing your search or filters.</span></div>}</section>;
}

export default App;