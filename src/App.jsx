import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, BookOpen, Bookmark, Check, Compass, FileText,
  GraduationCap, Heart, Home, Layers3, Menu, PlayCircle, Plus, Search,
  ShieldCheck, Sparkles, UploadCloud, UserRound, Users, X, Pencil, Trash2, Settings, Mail, ChevronLeft, ChevronRight, LogOut
} from "lucide-react";
import AuthModal from "./components/AuthModal.jsx";
import { isSupabaseConfigured, supabase } from "./lib/supabase.js";

const sampleResources = [
  { id: "sample-1", title: "The Foundations of Web Development", type: "Course", category: "Technology", creator: "Axion Learning", description: "A practical path through HTML, CSS and JavaScript for curious beginners.", level: "Beginner", likes: 128, color: "violet" },
  { id: "sample-2", title: "Physics: Motion & Forces", type: "notes", category: "Science", creator: "StudyLab", description: "Clear revision notes, worked examples and quick concept checks.", level: "School", likes: 94, color: "blue" },
  { id: "sample-3", title: "Design Thinking Starter Kit", type: "PDF", category: "Design", creator: "Makers Club", description: "A compact workbook for turning observations into useful ideas.", level: "All levels", likes: 76, color: "orange" },
  { id: "sample-4", title: "Build Your First Python Project", type: "Video", category: "Technology", creator: "CodeWithA", description: "Learn by making a small, real project from the first line of code.", level: "Beginner", likes: 211, color: "green" },
  { id: "sample-5", title: "Better Study Systems", type: "Course", category: "Productivity", creator: "Focus Foundry", description: "Plan focused sessions, review actively and make learning stick.", level: "All levels", likes: 163, color: "pink" },
  { id: "sample-6", title: "Algebra Quick Reference", type: "Notes", category: "Mathematics", creator: "Math Corner", description: "A friendly reference for common algebra rules and examples.", level: "School", likes: 58, color: "cyan" }
];

const nav = [
  { id: "Home", icon: Home }, { id: "Discover", icon: Compass },
  { id: "Create", icon: Plus }, { id: "Profile", icon: UserRound }, { id: "About", icon: Layers3 }
];
const colorByType = { Course: "violet", Notes: "blue", PDF: "orange", Video: "green" };

function getUploadMime(file) {
  const known = { "application/pdf": "application/pdf", "image/png": "image/png", "image/jpeg": "image/jpeg" };
  if (known[file?.type]) return known[file.type];
  const ext = file?.name?.split(".").pop()?.toLowerCase();
  return ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : ["jpg", "jpeg"].includes(ext) ? "image/jpeg" : "";
}

function safeExternalUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.toString() : "";
  } catch {
    return "";
  }
}

function mapResource(row, likeCount = 0) {
  return {
    id: row.id,
    title: row.title,
    type: row.resource_type,
    category: row.category?.name || "Other",
    creator: row.creator?.display_name || "EduEarn creator",
    creatorId: row.creator?.id || null,
    creatorUsername: row.creator?.username || "",
    description: row.description,
    level: "Community",
    likes: likeCount,
    color: colorByType[row.resource_type] || "cyan",
    sourceUrl: safeExternalUrl(row.source_url),
    storagePath: row.storage_path || "",
    thumbnail_url: safeExternalUrl(row.thumbnail_url)
  };
}

function App() {
  const [page, setPage] = useState("Home");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [resources, setResources] = useState(sampleResources);
  const [saved, setSaved] = useState([]);
  const [liked, setLiked] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [profileEditOpen, setProfileEditOpen] = useState(false);
  const [showPublish, setShowPublish] = useState(false);
  const [notice, setNotice] = useState("");
  const [loadingResources, setLoadingResources] = useState(false);
  const [formBusy, setFormBusy] = useState(false);
  const [drafts, setDrafts] = useState([]);
  const [creatorCategories, setCreatorCategories] = useState([]);
  const [draftsLoading, setDraftsLoading] = useState(false);
  const [editingDraftId, setEditingDraftId] = useState(null);
  const [deleteBusyId, setDeleteBusyId] = useState(null);
  const [isModerator, setIsModerator] = useState(false);
  const [reviewQueue, setReviewQueue] = useState([]);
  const [moderationBusyId, setModerationBusyId] = useState(null);
  const [profile, setProfile] = useState({ username: "", display_name: "", bio: "", avatar_url: "", account_type: "learner" });
  const [profileStats, setProfileStats] = useState({ published: 0, likes: 0, subscribers: 0 });
  const [profileBusy, setProfileBusy] = useState(false);
  const [publicCreator, setPublicCreator] = useState(null);
  const [creatorResources, setCreatorResources] = useState([]);
  const [creatorSubscriberCount, setCreatorSubscriberCount] = useState(0);
  const [subscribedToCreator, setSubscribedToCreator] = useState(false);
  const [creatorLoading, setCreatorLoading] = useState(false);
  const [resourceDetail, setResourceDetail] = useState(null);
  const [form, setForm] = useState({ title: "", type: "notes", description: "", link: "", categoryId: "", storagePath: "" });
  const [selectedFile, setSelectedFile] = useState(null);
  const [session, setSession] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("signup");
  const [profileSection, setProfileSection] = useState("Profile");
  const [darkMode, setDarkMode] = useState(() => { try { return localStorage.getItem("eduearn-theme") === "dark"; } catch { return false; } });

  useEffect(() => {
    const timer = window.setInterval(() => setActiveSlide(index => (index + 1) % 3), 5200);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    try { localStorage.setItem("eduearn-theme", darkMode ? "dark" : "light"); } catch {}
  }, [darkMode]);

  async function loadResources() {
    if (!supabase) return;
    setLoadingResources(true);
    const [{ data, error }, { data: likeRows, error: likesError }] = await Promise.all([
      supabase.from("resources")
        .select("id,title,description,resource_type,source_url,storage_path,thumbnail_url,created_at,category:categories!resources_category_id_fkey(name),creator:profiles!resources_creator_id_fkey(id,username,display_name,bio,avatar_url,account_type)")
        .eq("status", "published")
        .order("created_at", { ascending: false }),
      supabase.from("resource_likes").select("resource_id")
    ]);
    if (error) {
      setNotice("We couldn't load the community library. Please refresh and try again.");
      setLoadingResources(false);
      return;
    }
    if (likesError) {
      setNotice("Resources loaded, but like counts are temporarily unavailable.");
    }
    const counts = (likeRows || []).reduce((acc, row) => {
      acc[row.resource_id] = (acc[row.resource_id] || 0) + 1;
      return acc;
    }, {});
    const mapped = await Promise.all((data || []).map(async row => {
      let fileUrl = "";
      if (row.storage_path) {
        const { data: signed } = await supabase.storage.from("eduearn-private").createSignedUrl(row.storage_path, 3600);
        fileUrl = signed?.signedUrl || "";
      }
      return { ...mapResource(row, counts[row.id] || 0), sourceUrl: safeExternalUrl(row.source_url) || fileUrl };
    }));
    setResources(mapped);
    setLoadingResources(false);
  }

  async function loadCreatorDrafts(userId) {
    if (!supabase || !userId) { setDrafts([]); return; }
    setDraftsLoading(true);
    const [{ data, error }, { data: cats }] = await Promise.all([
      supabase.from("resources").select("id,title,description,resource_type,source_url,storage_path,category_id,created_at").eq("creator_id", userId).in("status", ["draft", "pending_review"]).order("created_at", { ascending: false }),
      supabase.from("categories").select("id,name").order("name")
    ]);
    if (error) setNotice("We couldn't load your creator drafts. Please refresh and try again.");
    else setDrafts(data || []);
    setCreatorCategories(cats || []);
    setDraftsLoading(false);
  }

  async function loadModerationQueue(userId) {
    if (!supabase || !userId) { setIsModerator(false); setReviewQueue([]); return; }
    const { data: membership, error: membershipError } = await supabase
      .from("moderators").select("user_id").eq("user_id", userId).maybeSingle();
    if (membershipError || !membership) { setIsModerator(false); setReviewQueue([]); return; }
    setIsModerator(true);
    const { data, error } = await supabase.from("resources")
      .select("id,title,description,resource_type,source_url,storage_path,category_id,created_at,category:categories(name),creator:profiles(display_name)")
      .eq("status", "pending_review").order("created_at", { ascending: true });
    if (error) setNotice("The moderation queue could not be loaded.");
    else {
      const queue = await Promise.all((data || []).map(async item => {
        let fileUrl = "";
        if (item.storage_path) {
          const { data: signed } = await supabase.storage.from("eduearn-private").createSignedUrl(item.storage_path, 900);
          fileUrl = signed?.signedUrl || "";
        }
        return { ...item, fileUrl };
      }));
      setReviewQueue(queue);
    }
  }

  async function openCreatorProfile(userId) {
    if (!supabase || !userId) return;
    setCreatorLoading(true);
    setPage("Creator");
    const [profileResult, resourcesResult, subscriptionsResult] = await Promise.all([
      supabase.from("profiles").select("id,username,display_name,bio,avatar_url,account_type").eq("id", userId).maybeSingle(),
      supabase.from("resources").select("id,title,description,resource_type,source_url,storage_path,thumbnail_url,created_at,category:categories!resources_category_id_fkey(name),creator:profiles!resources_creator_id_fkey(id,username,display_name,bio,avatar_url,account_type)").eq("creator_id", userId).eq("status", "published").order("created_at", { ascending: false }),
      supabase.from("creator_subscriptions").select("subscriber_id", { count: "exact", head: true }).eq("creator_id", userId)
    ]);
    if (profileResult.error || !profileResult.data) {
      setPublicCreator(null);
      setCreatorResources([]);
      setNotice("We couldn't find that creator profile.");
      setCreatorLoading(false);
      return;
    }
    const rows = resourcesResult.data || [];
    const ids = rows.map(row => row.id);
    const likesResult = ids.length ? await supabase.from("resource_likes").select("resource_id").in("resource_id", ids) : { data: [] };
    const counts = (likesResult.data || []).reduce((acc, row) => {
      acc[row.resource_id] = (acc[row.resource_id] || 0) + 1;
      return acc;
    }, {});
    setPublicCreator(profileResult.data);
    const creatorItems = await Promise.all(rows.map(async row => {
      let fileUrl = "";
      if (row.storage_path) {
        const { data: signed } = await supabase.storage.from("eduearn-private").createSignedUrl(row.storage_path, 3600);
        fileUrl = signed?.signedUrl || "";
      }
      return { ...mapResource(row, counts[row.id] || 0), sourceUrl: safeExternalUrl(row.source_url) || fileUrl };
    }));
    setCreatorResources(creatorItems);
    setCreatorSubscriberCount(subscriptionsResult.count || 0);
    if (session?.user && session.user.id !== userId) {
      const { data: subscription } = await supabase.from("creator_subscriptions").select("creator_id").eq("subscriber_id", session.user.id).eq("creator_id", userId).maybeSingle();
      setSubscribedToCreator(!!subscription);
    } else setSubscribedToCreator(false);
    setCreatorLoading(false);
  }

  async function toggleCreatorSubscription() {
    if (!session?.user) { setAuthOpen(true); return; }
    if (!publicCreator || publicCreator.id === session.user.id) return;
    const result = subscribedToCreator
      ? await supabase.from("creator_subscriptions").delete().eq("subscriber_id", session.user.id).eq("creator_id", publicCreator.id)
      : await supabase.from("creator_subscriptions").insert({ subscriber_id: session.user.id, creator_id: publicCreator.id });
    if (result.error) { setNotice("We couldn't update your subscription. Please try again."); return; }
    setSubscribedToCreator(!subscribedToCreator);
    setCreatorSubscriberCount(count => Math.max(0, count + (subscribedToCreator ? -1 : 1)));
  }

  async function loadProfileData(userId) {
    if (!supabase || !userId) {
      setProfile({ username: "", display_name: "", bio: "", avatar_url: "", account_type: "learner" });
      setProfileStats({ published: 0, likes: 0, subscribers: 0 });
      return;
    }
    const [profileResult, publishedResult, likesResult, subscribersResult] = await Promise.all([
      supabase.from("profiles").select("username,display_name,bio,avatar_url,account_type").eq("id", userId).maybeSingle(),
      supabase.from("resources").select("id", { count: "exact", head: true }).eq("creator_id", userId).eq("status", "published"),
      supabase.from("resource_likes").select("resource_id,resources!inner(creator_id)", { count: "exact", head: true }).eq("resources.creator_id", userId),
      supabase.from("creator_subscriptions").select("subscriber_id", { count: "exact", head: true }).eq("creator_id", userId)
    ]);
    if (profileResult.data) setProfile({
      username: profileResult.data.username || "",
      display_name: profileResult.data.display_name || "",
      bio: profileResult.data.bio || "",
      avatar_url: profileResult.data.avatar_url || "",
      account_type: profileResult.data.account_type || "learner"
    });
    else if (profileResult.error) setNotice("We couldn't load your profile details.");
    setProfileStats({
      published: publishedResult.count || 0,
      likes: likesResult.count || 0,
      subscribers: subscribersResult.count || 0
    });
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (!supabase || !session?.user) { setAuthOpen(true); return; }
    const username = profile.username.trim().replace(/^@/, "").toLowerCase();
    const displayName = profile.display_name.trim();
    const avatar = profile.avatar_url.trim() ? safeExternalUrl(profile.avatar_url.trim()) : null;
    if (username && !/^[a-z0-9_]{3,24}$/.test(username)) {
      setNotice("Username must be 3–24 characters using letters, numbers or underscores.");
      return;
    }
    if (!displayName || displayName.length > 60 || profile.bio.length > 280) {
      setNotice("Add a display name (up to 60 characters) and keep your bio within 280 characters.");
      return;
    }
    if (profile.avatar_url.trim() && !avatar) {
      setNotice("Profile image link must be a valid http or https URL.");
      return;
    }
    setProfileBusy(true);
    const { error } = await supabase.from("profiles").update({
      username: username || null,
      display_name: displayName,
      bio: profile.bio.trim(),
      avatar_url: avatar,
      account_type: profile.account_type
    }).eq("id", session.user.id);
    setProfileBusy(false);
    if (error) {
      setNotice(error.code === "23505" ? "That username is already taken. Please choose another." : "We couldn't save your profile. Please check your details and try again.");
      return;
    }
    setProfile(current => ({ ...current, username, display_name: displayName, bio: current.bio.trim(), avatar_url: avatar || "" }));
    setNotice("Your profile has been updated.");
  }

  async function loadPersonalActivity(userId) {
    if (!supabase || !userId) {
      setSaved([]);
      setLiked([]);
      return;
    }
    const [{ data: savedRows, error: savedError }, { data: likeRows, error: likeError }] = await Promise.all([
      supabase.from("saved_resources").select("resource_id").eq("user_id", userId),
      supabase.from("resource_likes").select("resource_id").eq("user_id", userId)
    ]);
    if (!savedError) setSaved((savedRows || []).map(row => row.resource_id));
    if (!likeError) setLiked((likeRows || []).map(row => row.resource_id));
  }

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      loadPersonalActivity(data.session?.user?.id);
      loadCreatorDrafts(data.session?.user?.id);
      loadModerationQueue(data.session?.user?.id);
      loadProfileData(data.session?.user?.id);
    });
    loadResources();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      loadPersonalActivity(nextSession?.user?.id);
      loadCreatorDrafts(nextSession?.user?.id);
      loadModerationQueue(nextSession?.user?.id);
      loadProfileData(nextSession?.user?.id);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const categories = useMemo(() => ["All", ...new Set(resources.map(item => item.category).filter(Boolean))], [resources]);
  const filtered = useMemo(() => resources.filter(item =>
    (category === "All" || item.category === category) &&
    (page !== "Profile" || saved.includes(item.id)) &&
    [item.title, item.creator, item.description, item.category].join(" ").toLowerCase().includes(query.toLowerCase())
  ), [resources, category, query, page, saved]);

  const go = (id) => { setPage(id); if (id === "Profile") setProfileSection("Profile"); setResourceDetail(null); setQuery(""); setCategory("All"); setMobileOpen(false); setSearchOpen(false); setProfileEditOpen(false); };

  function openResourceDetail(item) {
    setResourceDetail(item);
    setPage("Resource");
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleSaved(id) {
    if (String(id).startsWith("sample-")) {
      setNotice("Sign in and explore published resources to save them to your account.");
      return;
    }
    if (!session?.user) { setAuthOpen(true); return; }
    const alreadySaved = saved.includes(id);
    const result = alreadySaved
      ? await supabase.from("saved_resources").delete().eq("user_id", session.user.id).eq("resource_id", id)
      : await supabase.from("saved_resources").insert({ user_id: session.user.id, resource_id: id });
    if (result.error) {
      setNotice("We couldn't update your saved resources. Please try again.");
      return;
    }
    setSaved(current => alreadySaved ? current.filter(item => item !== id) : [...current, id]);
  }

  async function toggleLiked(id) {
    if (String(id).startsWith("sample-")) {
      setNotice("Likes will be available on community-published resources.");
      return;
    }
    if (!session?.user) { setAuthOpen(true); return; }
    const alreadyLiked = liked.includes(id);
    const result = alreadyLiked
      ? await supabase.from("resource_likes").delete().eq("user_id", session.user.id).eq("resource_id", id)
      : await supabase.from("resource_likes").insert({ user_id: session.user.id, resource_id: id });
    if (result.error) {
      setNotice("We couldn't update your like. Please try again.");
      return;
    }
    setLiked(current => alreadyLiked ? current.filter(item => item !== id) : [...current, id]);
    setResources(current => current.map(item => item.id === id ? { ...item, likes: Math.max(0, item.likes + (alreadyLiked ? -1 : 1)) } : item));
  }

  async function submit(event) {
    event.preventDefault();
    if (!session?.user || !supabase) { setAuthOpen(true); return; }
    const safeLink = form.link.trim() ? safeExternalUrl(form.link.trim()) : "";
    if (form.link.trim() && !safeLink) { setNotice("Please enter a valid http or https link."); return; }
    if (selectedFile && safeLink) { setNotice("Choose either a file upload or an external link, not both."); return; }
    if (!selectedFile && !safeLink && !form.storagePath) { setNotice("Add a PDF/image file or an external resource link."); return; }
    const uploadMime = selectedFile ? getUploadMime(selectedFile) : "";
    if (selectedFile && (!uploadMime || selectedFile.size > 10 * 1024 * 1024)) {
      setNotice("This file can't be uploaded. Choose a PDF, PNG or JPEG file no larger than 10 MB."); return;
    }
    setFormBusy(true);
    const previousPath = form.storagePath || "";
    const draftPayload = {
      title: form.title.trim(), description: form.description.trim(), resource_type: String(form.type || "notes").toLowerCase(),
      source_url: safeLink || null, storage_path: selectedFile ? null : (safeLink ? null : previousPath),
      category_id: form.categoryId || null
    };
    let resourceId = editingDraftId;
    let error = null;
    if (editingDraftId) {
      const result = await supabase.from("resources").update(draftPayload)
        .eq("id", editingDraftId).eq("creator_id", session.user.id).eq("status", "draft");
      error = result.error;
    } else {
      const result = await supabase.from("resources").insert({
        ...draftPayload, creator_id: session.user.id, status: "draft"
      }).select("id").single();
      error = result.error;
      resourceId = result.data?.id;
    }
    if (!error && selectedFile && resourceId) {
      const extension = uploadMime === "application/pdf" ? "pdf" : uploadMime === "image/png" ? "png" : "jpg";
      const path = session.user.id + "/" + resourceId + "/" + crypto.randomUUID() + "." + extension;
      const upload = await supabase.storage.from("eduearn-private").upload(path, selectedFile, {
        contentType: uploadMime, upsert: false
      });
      if (upload.error) {
        error = upload.error;
        if (previousPath) {
          await supabase.from("resources").update({ storage_path: previousPath, source_url: null })
            .eq("id", resourceId).eq("creator_id", session.user.id).eq("status", "draft");
        }
      } else {
        const linked = await supabase.from("resources").update({ storage_path: path, source_url: null })
          .eq("id", resourceId).eq("creator_id", session.user.id).eq("status", "draft");
        error = linked.error;
        if (error) await supabase.storage.from("eduearn-private").remove([path]);
      }
    }
    if (!error && previousPath && (selectedFile || safeLink)) {
      await supabase.storage.from("eduearn-private").remove([previousPath]);
    }
    setFormBusy(false);
    if (error) {
      setNotice("EduEarn couldn't save this resource: " + (error?.message || "Unknown storage or database error") + ". Check that you're signed in and the file is PDF, PNG or JPEG under 10 MB.");
      return;
    }
    setNotice(editingDraftId ? "Your draft has been updated." : "Your private draft has been saved. It is not public yet.");
    setShowPublish(false);
    setEditingDraftId(null);
    setSelectedFile(null);
    setForm({ title: "", type: "Notes", description: "", link: "", categoryId: "", storagePath: "" });
    await loadCreatorDrafts(session.user.id);
  }

  function openDraftEditor(draft) {
    setEditingDraftId(draft.id);
    setSelectedFile(null);
    setForm({ title: draft.title || "", type: draft.resource_type || "Notes", description: draft.description || "", link: draft.source_url || "", categoryId: draft.category_id || "", storagePath: draft.storage_path || "" });
    setShowPublish(true);
  }

  async function moderateResource(id, status) {
    if (!isModerator || !session?.user || !supabase) return;
    setModerationBusyId(id);
    const { error } = await supabase.from("resources").update({ status }).eq("id", id).eq("status", "pending_review");
    setModerationBusyId(null);
    if (error) { setNotice("We couldn't update this review. Please try again."); return; }
    setReviewQueue(current => current.filter(item => item.id !== id));
    setNotice(status === "published" ? "Resource approved and published." : "Resource rejected. The creator can revise and resubmit it.");
    if (status === "published") await loadResources();
  }

  async function submitDraftForReview(id) {
    if (!session?.user || !supabase) return;
    setDeleteBusyId(id);
    const { error } = await supabase.from("resources").update({ status: "pending_review" }).eq("id", id).eq("creator_id", session.user.id).eq("status", "draft");
    setDeleteBusyId(null);
    if (error) setNotice("We couldn't submit this resource. Please try again.");
    else { setNotice("Submitted for review. It will stay private until approved."); await loadCreatorDrafts(session.user.id); }
  }

  async function deleteDraft(id) {
    if (!session?.user || !supabase) return;
    setDeleteBusyId(id);
    const draft = drafts.find(item => item.id === id);
    if (draft?.storage_path) {
      const { error: fileError } = await supabase.storage.from("eduearn-private").remove([draft.storage_path]);
      if (fileError) { setDeleteBusyId(null); setNotice("We couldn't remove the attached file. Please try again."); return; }
    }
    const { error } = await supabase.from("resources").delete().eq("id", id).eq("creator_id", session.user.id).eq("status", "draft");
    setDeleteBusyId(null);
    if (error) setNotice("We couldn't delete that draft. Please try again.");
    else { setDrafts(current => current.filter(draft => draft.id !== id)); setNotice("Draft deleted."); }
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setNotice("Could not sign out. Please try again.");
    else {
      setSession(null);
      setSaved([]);
      setLiked([]);
      setDrafts([]);
      setIsModerator(false);
      setReviewQueue([]);
      loadProfileData(null);
      go("Home");
      setNotice("You have signed out.");
    }
  }

  const visibleHomeResources = isSupabaseConfigured ? resources.slice(0, 3) : sampleResources.slice(0, 3);

  if (!session?.user) return <LandingPage onAuth={mode => { setAuthMode(mode); setAuthOpen(true); }} authMode={authMode} authOpen={authOpen} onCloseAuth={() => setAuthOpen(false)} onSignedIn={nextSession => { setSession(nextSession); loadPersonalActivity(nextSession?.user?.id); loadCreatorDrafts(nextSession?.user?.id); loadModerationQueue(nextSession?.user?.id); loadProfileData(nextSession?.user?.id); }} />;

  return <div className={sidebarCollapsed ? "app-shell sidebar-collapsed" : "app-shell"}>
    <aside className={mobileOpen ? "sidebar open" : "sidebar"}>
      <div className="brand"><div className="brand-mark">E</div><div><strong>EduEarn</strong><span>BY AXION CO.</span></div><button className="mobile-close icon-btn" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map(({id, icon: Icon}) => <button key={id} className={page === id ? "nav-item active" : "nav-item"} onClick={() => go(id)}><Icon size={18}/><span>{id}</span>{id === "Create" && <span className="nav-plus">+</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="creator-card"><div className="creator-spark"><Sparkles size={17}/></div><strong>Have something to share?</strong><p>Turn what you know into something others can learn from.</p><button onClick={() => go("Create")}>Start creating <ArrowRight size={14}/></button></div><div className="sidebar-foot"><ShieldCheck size={14}/> Built for curious minds</div></div>
    </aside>
    {mobileOpen && <button className="mobile-sidebar-backdrop" aria-label="Close navigation menu" onClick={() => setMobileOpen(false)} />}

    <main className="main-area">
      <header className="topbar"><button className="topbar-menu icon-btn" onClick={() => { if (window.innerWidth > 1050) setSidebarCollapsed(value => !value); else setMobileOpen(true); }} aria-label="Toggle workspace menu"><Menu size={21}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{page}</b></div><div className="top-actions"><button className={searchOpen ? "topbar-icon active" : "topbar-icon"} onClick={() => { setSearchOpen(value => !value); if (!searchOpen) setPage("Discover"); }} aria-label="Open discover search"><Search size={19}/></button>{searchOpen && <div className="search-box topbar-search"><input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search learning resources..." aria-label="Search resources"/><kbd>ESC</kbd></div>}<button className="avatar" onClick={() => go("Profile")} aria-label="Open profile">{profile.avatar_url ? <img src={safeExternalUrl(profile.avatar_url)} alt=""/> : (profile.display_name || session.user.email || "U").slice(0,1).toUpperCase()}</button><button className="topbar-icon" onClick={() => { go("Profile"); setProfileSection("Settings"); }} aria-label="Open settings"><Settings size={19}/></button></div></header>
      <div className="workspace-site-banner" aria-label="EduEarn site banner"><img src="/eduearn-banner.svg" alt="Axion Co. presents EduEarn — Free Study Notes, Share Knowledge, Earn Together"/></div>
      <div className="page-content">
        {page === "Home" && <><section className="home-highlights" aria-label="EduEarn highlights"><div className="home-slide-track">{[{eyebrow:"DISCOVER MORE",title:"Find your next big idea.",copy:"Explore notes, courses and resources shared by curious learners.",action:"Explore library",target:"Discover"},{eyebrow:"SHARE WHAT YOU KNOW",title:"Your knowledge can help someone.",copy:"Create a resource and make learning easier for the next person.",action:"Start creating",target:"Create"},{eyebrow:"GROW TOGETHER",title:"A community built around learning.",copy:"Save useful resources, follow creators and keep discovering.",action:"Meet the community",target:"Discover"}].map((slide,index)=><article key={slide.title} className={activeSlide===index ? "home-slide active" : "home-slide"} aria-hidden={activeSlide!==index}><div className="home-slide-copy"><span className="eyebrow">{slide.eyebrow}</span><h2>{slide.title}</h2><p>{slide.copy}</p><button className="primary-btn" onClick={() => go(slide.target)}>{slide.action} <ArrowRight size={15}/></button></div><div className="home-slide-art"><span>{String(index+1).padStart(2,"0")}</span><BookOpen size={76}/></div></article>)}</div><div className="home-slide-controls"><button className="slide-arrow" onClick={() => setActiveSlide(value => (value+2)%3)} aria-label="Previous highlight"><ChevronLeft size={18}/></button><div className="slide-dots">{[0,1,2].map(index=><button key={index} className={activeSlide===index ? "slide-dot active" : "slide-dot"} onClick={() => setActiveSlide(index)} aria-label={"Show highlight "+(index+1)}/>)}</div><button className="slide-arrow" onClick={() => setActiveSlide(value => (value+1)%3)} aria-label="Next highlight"><ChevronRight size={18}/></button></div></section><section className="brand-banner-wrap"><div className="brand-banner-actions"><div><span className="eyebrow">THE LEARNING COMMUNITY</span><p>Learn freely. Share what you know. Grow together.</p></div><div className="hero-actions"><button className="primary-btn" onClick={() => go("Discover")}>Explore learning <ArrowRight size={16}/></button><button className="text-btn" onClick={() => go("Create")}>Become a creator</button></div></div></section><section className="stats-row"><div><strong>Open learning</strong><span>Knowledge for everyone</span></div><div><strong>Creator-first</strong><span>Make your work matter</span></div><div><strong>One community</strong><span>Learn and grow together</span></div></section><ResourceSection items={visibleHomeResources} saved={saved} liked={liked} onSave={toggleSaved} onLike={toggleLiked} onCreator={openCreatorProfile} onOpen={openResourceDetail} onDiscover={() => go("Discover")} title="Picked for curious minds" subtitle={isSupabaseConfigured ? "Recently published by the community." : "A few places to start your next learning journey."}/></>}
        {page === "Discover" && <><PageHeading eyebrow="THE LIBRARY" title="Find your next" italic="aha moment." description="Explore courses, notes, videos and useful resources shared by the community."/><div className="filter-row">{categories.map(c => <button key={c} onClick={() => setCategory(c)} className={category === c ? "filter-chip selected" : "filter-chip"}>{c}</button>)}</div>{loadingResources && <p className="loading-note">Loading community resources…</p>}<ResourceSection items={filtered} saved={saved} liked={liked} onSave={toggleSaved} onLike={toggleLiked} onCreator={openCreatorProfile} onOpen={openResourceDetail} title="Explore resources" subtitle={filtered.length + " published resources"} empty={isSupabaseConfigured ? "No published resources yet. Be the first to share something useful." : "No resources match that search. Try another keyword or category."}/></>}
        {page === "Create" && <><PageHeading eyebrow="YOUR CREATOR SPACE" title="Your ideas deserve" italic="an audience." description="Sign in first, then upload a PDF or image, or add a learning link. Your submission is saved privately before review."/><div className="create-grid"><div className="create-panel"><div className="panel-icon"><UploadCloud/></div><h3>Create a resource</h3><p>{session?.user ? "Upload a PDF, PNG or JPEG (up to 10 MB), or share a learning link." : "Sign in to unlock file uploads and create a private resource draft."}</p><button className="primary-btn" onClick={() => { if (!session?.user) { setAuthOpen(true); return; } setEditingDraftId(null); setForm({ title: "", type: "Notes", description: "", link: "", categoryId: "", storagePath: "" }); setSelectedFile(null); setShowPublish(true); }}>{session?.user ? "Upload a resource" : "Sign in to upload"} <ArrowRight size={16}/></button></div><div className="create-panel muted-panel"><div className="panel-icon"><GraduationCap/></div><h3>Grow as a creator</h3><p>Build a thoughtful library, connect with learners and track your progress.</p><span className="creator-status">Creator tools · Early access</span></div></div>
{isModerator && <section className="drafts-panel moderation-panel"><div className="section-heading"><div><h2>Moderation queue</h2><p>{reviewQueue.length} submissions awaiting your review</p></div><button className="text-btn" onClick={() => loadModerationQueue(session?.user?.id)}>Refresh queue <ArrowRight size={15}/></button></div>{reviewQueue.length ? <div className="draft-list">{reviewQueue.map(item => <article className="draft-row" key={item.id}><div className="draft-file"><ShieldCheck size={20}/></div><div className="draft-details"><strong>{item.title}</strong><span>{item.resource_type} · {item.category?.name || "Uncategorized"} · By {item.creator?.display_name || "EduEarn creator"}</span><p>{item.description}</p><a className="review-link" href={safeExternalUrl(item.source_url) || item.fileUrl || "#"} target={(safeExternalUrl(item.source_url) || item.fileUrl) ? "_blank" : undefined} rel="noreferrer">Open submitted resource</a></div><div className="draft-actions"><button className="primary-btn" disabled={moderationBusyId === item.id} onClick={() => moderateResource(item.id, "published")}>Approve & publish</button><button className="draft-delete" disabled={moderationBusyId === item.id} onClick={() => moderateResource(item.id, "rejected")} aria-label={"Reject " + item.title}>Reject</button></div></article>)}</div> : <div className="empty-state"><ShieldCheck size={24}/><strong>Queue is clear.</strong><span>New creator submissions will appear here.</span></div>}</section>}
<section className="drafts-panel"><div className="section-heading"><div><h2>Your private drafts</h2><p>{drafts.filter(d => d.status === "draft").length} drafts · {drafts.filter(d => d.status === "pending_review").length} awaiting review</p></div><button className="text-btn" onClick={() => session?.user ? loadCreatorDrafts(session.user.id) : setAuthOpen(true)}>Refresh <ArrowRight size={15}/></button></div>{!session?.user ? <div className="empty-state"><UserRound size={24}/><strong>Sign in to manage your drafts.</strong><span>Your creator workspace will appear here.</span></div> : draftsLoading ? <p className="loading-note">Loading your drafts…</p> : drafts.length ? <div className="draft-list">{drafts.map(draft => <article className="draft-row" key={draft.id}><div className="draft-file"><FileText size={20}/></div><div className="draft-details"><strong>{draft.title}</strong><span>{draft.resource_type} · {creatorCategories.find(c => c.id === draft.category_id)?.name || "Uncategorized"} · {draft.status === "pending_review" ? "Awaiting review" : "Private draft"}</span><p>{draft.description}</p></div><div className="draft-actions">{draft.status === "draft" ? <><button className="outline-btn" onClick={() => openDraftEditor(draft)}><Pencil size={14}/> Edit</button><button className="primary-btn" disabled={deleteBusyId === draft.id} onClick={() => submitDraftForReview(draft.id)}>Submit for review</button><button className="draft-delete" disabled={deleteBusyId === draft.id} onClick={() => deleteDraft(draft.id)} aria-label={"Delete " + draft.title}><Trash2 size={16}/></button></> : <span className="review-pill">In review</span>}</div></article>)}</div> : <div className="empty-state"><FileText size={24}/><strong>No drafts yet.</strong><span>Create your first resource draft above. It will stay private until a reviewed publishing workflow is ready.</span></div>}</section><div className="creator-note"><Sparkles size={18}/><div><strong>Start simple, grow steadily.</strong><p>Drafts stay private. Submit one for review when it is ready; only a trusted moderator can approve and publish it.</p></div></div></>}
        {page === "Profile" && <><PageHeading eyebrow="YOUR SPACE" title="A little library" italic="of your own." description="Manage your public creator profile and see how your learning resources are reaching people."/><div className="profile-tabs"><button className={profileSection === "Profile" ? "profile-tab active" : "profile-tab"} onClick={() => setProfileSection("Profile")}>Profile</button><button className={profileSection === "Settings" ? "profile-tab active" : "profile-tab"} onClick={() => setProfileSection("Settings")}>Settings</button></div>{profileSection === "Settings" ? <section className="settings-panel"><div className="settings-heading"><div><span className="eyebrow">APPEARANCE</span><h2>Theme</h2><p>Choose how EduEarn looks on this device.</p></div><span className="settings-theme-icon">{darkMode ? "☾" : "☀"}</span></div><div className="settings-option"><div><strong>Dark mode</strong><p>Use a darker interface that is easier on the eyes in low-light environments.</p></div><button type="button" role="switch" aria-checked={darkMode} className={darkMode ? "theme-switch on" : "theme-switch"} onClick={() => setDarkMode(value => !value)}><span/></button></div><p className="settings-note">Your preference is saved on this device and will be remembered when you return.</p></section> : <>
        {!session?.user ? <div className="empty-state"><UserRound size={24}/><strong>Sign in to manage your profile.</strong><button className="primary-btn" onClick={() => setAuthOpen(true)}>Sign in <ArrowRight size={15}/></button></div> : <>
        <section className="profile-summary"><div className="profile-summary-avatar">{profile.avatar_url ? <img src={safeExternalUrl(profile.avatar_url)} alt=""/> : (profile.display_name || session.user.email || "U").slice(0,1).toUpperCase()}</div><div className="profile-summary-main"><h2>{profile.display_name || "Your name"}</h2><span className="profile-summary-username">{profile.username ? "@"+profile.username : "Choose a username"}</span><p>{profile.bio || "Add a short bio to introduce yourself to the learning community."}</p><span className="profile-summary-email"><Mail size={14}/>{session.user.email}</span></div><div className="profile-summary-actions"><button className="outline-btn" type="button" onClick={() => setProfileEditOpen(value => !value)}><Pencil size={15}/>{profileEditOpen ? "Close editor" : "Edit profile"}</button><button className="profile-signout" type="button" onClick={signOut}><LogOut size={15}/>Sign out</button></div></section><div className="profile-stats"><div><strong>{profileStats.published}</strong><span>Published resources</span></div><div><strong>{profileStats.likes}</strong><span>Likes received</span></div><div><strong>{profileStats.subscribers}</strong><span>Subscribers</span></div></div>
        <form className={profileEditOpen ? "profile-editor profile-editor-open" : "profile-editor profile-editor-closed"} onSubmit={saveProfile}><div className="profile-editor-head"><div><h2>Your public profile</h2><p>These details are visible to visitors on EduEarn.</p>{profile.username && <button type="button" className="text-btn" onClick={() => openCreatorProfile(session.user.id)}>View public profile <ArrowRight size={14}/></button>}</div>{profile.avatar_url && <img src={safeExternalUrl(profile.avatar_url) || undefined} alt="Profile avatar preview" className="profile-avatar-preview"/>}</div>
        <label>Display name<input required maxLength="60" value={profile.display_name} onChange={e => setProfile({...profile,display_name:e.target.value})} placeholder="Your display name"/></label>
        <label>Username<input maxLength="25" value={profile.username} onChange={e => setProfile({...profile,username:e.target.value.replace(/^@/,"")})} placeholder="your_username"/></label>
        <label>Bio<textarea rows="3" maxLength="280" value={profile.bio} onChange={e => setProfile({...profile,bio:e.target.value})} placeholder="What do you enjoy learning or teaching?"/></label>
        <label>Profile image URL<input type="url" value={profile.avatar_url} onChange={e => setProfile({...profile,avatar_url:e.target.value})} placeholder="https://..."/></label>
        <label>Account type<select value={profile.account_type} onChange={e => setProfile({...profile,account_type:e.target.value})}><option value="learner">Learner</option><option value="creator">Creator</option><option value="both">Learner + Creator</option></select></label>
        <div className="profile-form-foot"><span>{profile.bio.length}/280 characters</span><button className="primary-btn" type="submit" disabled={profileBusy}>{profileBusy ? "Saving…" : "Save profile"} <ArrowRight size={15}/></button></div></form>
        </>}
        <ResourceSection items={filtered} saved={saved} liked={liked} onSave={toggleSaved} onLike={toggleLiked} onCreator={openCreatorProfile} title="Saved resources" subtitle={saved.length + " saved"} empty={session?.user ? "Nothing saved yet. Explore the library and bookmark something useful." : "Sign in to see and manage your saved resources."}/></> }</> }
        {page === "Privacy Policy" && <><PageHeading eyebrow="YOUR PRIVACY" title="Privacy" italic="comes first." description="A plain-language overview of the information EduEarn uses to provide your account and learning features."/><section className="legal-panel"><h2>Information and use</h2><p>EduEarn uses account details you provide, such as your email address and profile information, to operate your account, display your public creator profile when enabled, and support learning features.</p><h2>Resources and visibility</h2><p>Published resources and public profile details may be visible to other visitors. Private drafts remain private to you and authorized reviewers as described in the product.</p><h2>Storage and security</h2><p>We use service providers to host the application, authenticate accounts and store submitted resources. We apply access controls, but no online service can guarantee absolute security.</p><h2>Your choices</h2><p>You can update profile information and contact us at <a href="mailto:theaxion.co@gmail.com">theaxion.co@gmail.com</a> for privacy questions or account assistance.</p></section></>}
        {page === "Terms & Conditions" && <><PageHeading eyebrow="USING EDUEARN" title="Terms &" italic="conditions." description="A simple overview of the expectations for using this learning community."/><section className="legal-panel"><h2>Respectful, lawful use</h2><p>Use EduEarn responsibly. Do not upload unlawful, harmful, misleading or infringing material, or attempt to disrupt the service or access another person’s account.</p><h2>Your content</h2><p>You remain responsible for the content you submit and must have the rights and permissions needed to share it. Submissions may be reviewed before publication and may be removed if they violate these expectations.</p><h2>Service availability</h2><p>Features may change as EduEarn develops. We aim to keep the service useful and secure, but cannot promise uninterrupted availability.</p><h2>Contact</h2><p>Questions about these terms can be sent to <a href="mailto:theaxion.co@gmail.com">theaxion.co@gmail.com</a>.</p></section></>}
        {page === "Contact" && <><PageHeading eyebrow="GET IN TOUCH" title="We're here" italic="to listen." description="Questions, ideas or feedback about EduEarn? Reach the Axion Co. team."/><section className="legal-panel contact-panel"><Mail size={28}/><h2>Contact Axion Co.</h2><a className="contact-email" href="mailto:theaxion.co@gmail.com">theaxion.co@gmail.com</a></section></>}
        {page === "Creator" && <><PageHeading eyebrow="CREATOR PROFILE" title={publicCreator?.display_name || "Creator"} italic={publicCreator?.username ? "@" + publicCreator.username : "EduEarn community"} description={publicCreator?.bio || "A member of the EduEarn learning community."}/>
        {creatorLoading ? <p className="loading-note">Loading creator profile…</p> : publicCreator ? <><div className="public-creator-card">{publicCreator.avatar_url ? <img src={safeExternalUrl(publicCreator.avatar_url) || undefined} alt="" className="public-creator-avatar"/> : <div className="public-creator-avatar placeholder">{(publicCreator.display_name || "E").slice(0,1).toUpperCase()}</div>}<div className="public-creator-copy"><strong>{publicCreator.display_name}</strong><span>{publicCreator.username ? "@" + publicCreator.username : "EduEarn creator"} · {publicCreator.account_type === "both" ? "Learner + Creator" : "Creator"}</span><p>{publicCreator.bio || "Sharing useful learning resources with the community."}</p></div>{session?.user?.id !== publicCreator.id && <button className="primary-btn" onClick={toggleCreatorSubscription}>{subscribedToCreator ? "Subscribed ✓" : "Subscribe"} <Users size={15}/></button>}</div><div className="profile-stats"><div><strong>{creatorResources.length}</strong><span>Published resources</span></div><div><strong>{creatorResources.reduce((sum,item) => sum + item.likes,0)}</strong><span>Likes received</span></div><div><strong>{session?.user?.id === publicCreator.id ? creatorSubscriberCount : "—"}</strong><span>Subscribers</span></div></div><ResourceSection items={creatorResources} saved={saved} liked={liked} onSave={toggleSaved} onLike={toggleLiked} onCreator={openCreatorProfile} title="Published resources" subtitle={creatorResources.length + " shared with the community"} empty="This creator hasn't published any resources yet."/></> : <div className="empty-state"><UserRound size={24}/><strong>Creator profile unavailable.</strong></div>}</>}
        {page === "Resource" && <><PageHeading eyebrow="RESOURCE DETAILS" title={resourceDetail?.title || "Learning resource"} italic="Explore and learn." description={resourceDetail?.description || "Resource information from the EduEarn community."}/>{resourceDetail && <><div className="resource-detail-panel"><div className="resource-detail-meta"><span>{resourceDetail.type}</span><span>{resourceDetail.category}</span><span>{resourceDetail.level}</span></div><p>{resourceDetail.description}</p><div className="resource-detail-actions">{resourceDetail.creatorId && <button className="outline-btn" onClick={() => openCreatorProfile(resourceDetail.creatorId)}>View creator profile <ArrowRight size={14}/></button>}{resourceDetail.sourceUrl ? <a className="primary-btn" href={resourceDetail.sourceUrl} target="_blank" rel="noreferrer">Open learning material <ArrowRight size={15}/></a> : <span className="detail-unavailable">The creator has not attached an accessible file or link yet.</span>}</div></div><ResourceSection items={[resourceDetail]} saved={saved} liked={liked} onSave={toggleSaved} onLike={toggleLiked} onCreator={openCreatorProfile} onOpen={openResourceDetail} title="Your learning resource" subtitle="Save it or give the creator a like."/></>}</>}
        {page === "About" && <><section className="about-brand-banner"><img src="/eduearn-banner.svg" alt="Axion Co. presents EduEarn"/></section><section className="about-intro"><span className="eyebrow">ABOUT EDU EARN</span><h1>Axion Co. presents EduEarn<br/><em>by Madhav Sharma &amp; Team.</em></h1><p>EduEarn is a learning community to discover useful resources, share knowledge and grow together.</p></section><div className="about-grid"><div><span className="about-number">01</span><h3>Learn openly</h3><p>Discover useful educational resources and follow your curiosity.</p></div><div><span className="about-number">02</span><h3>Create generously</h3><p>Share original work and help someone else understand something new.</p></div><div><span className="about-number">03</span><h3>Grow together</h3><p>Build a community where contribution, trust and quality matter.</p></div></div><div className="about-footer"><strong>EduEarn</strong><span>Presented by Axion Co.</span><span>Learning is the beginning.</span><a href="mailto:theaxion.co@gmail.com">Contact: theaxion.co@gmail.com</a></div></>}
      </div>
      <footer className="page-footer"><span>© 2026 Axion Co. · EduEarn</span><nav aria-label="Legal and company links"><button onClick={() => go("About")}>About</button><button onClick={() => go("Privacy Policy")}>Privacy Policy</button><button onClick={() => go("Terms & Conditions")}>T&amp;C’s</button><button onClick={() => go("Contact")}>Contact</button></nav><span>Learn <i>·</i> Create <i>·</i> Grow</span></footer>
    </main>
    {showPublish && <div className="modal-backdrop" onClick={() => setShowPublish(false)}><form className="publish-modal" onSubmit={submit} onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">NEW CONTRIBUTION</span><h2>{editingDraftId ? "Edit your resource draft" : "Create a resource draft"}</h2></div><button type="button" className="icon-btn" onClick={() => { setShowPublish(false); setEditingDraftId(null); }}><X/></button></div><label>Resource title<input required maxLength="120" value={form.title} onChange={e => setForm({...form,title:e.target.value})} placeholder="Give your resource a clear title"/></label><label>Category<select value={form.categoryId} onChange={e => setForm({...form,categoryId:e.target.value})}><option value="">Choose a category</option>{creatorCategories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Type<select value={form.type} onChange={e => setForm({...form,type:e.target.value})}><option value="notes">Notes</option><option value="course">Course</option><option value="video">Video</option><option value="pdf">PDF</option></select></label><label>Description<textarea required maxLength="1000" rows="3" value={form.description} onChange={e => setForm({...form,description:e.target.value})} placeholder="What will learners get from this?"/></label><label>External resource link (optional)<input type="url" value={form.link} onChange={e => setForm({...form,link:e.target.value})} placeholder="https://..."/></label><label>Or upload a PDF / PNG / JPEG (max 10 MB)<input type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={e => setSelectedFile(e.target.files?.[0] || null)}/></label>{form.storagePath && !selectedFile && !form.link && <p className="modal-disclaimer">Existing private file attached. Choose a new file or link to replace it.</p>}{selectedFile && <p className="modal-disclaimer">Selected: {selectedFile.name}</p>}<button className="primary-btn full-btn" type="submit" disabled={formBusy}>{formBusy ? "Saving…" : editingDraftId ? "Update private draft" : "Save private draft"} <ArrowRight size={16}/></button><p className="modal-disclaimer">Files remain in private storage until a moderator approves the resource. Only PDF, PNG and JPEG files up to 10 MB are accepted.</p></form></div>}
    {authOpen && <AuthModal initialMode={authMode} onClose={() => setAuthOpen(false)} onSignedIn={nextSession => {setSession(nextSession);loadPersonalActivity(nextSession?.user?.id);loadCreatorDrafts(nextSession?.user?.id);loadModerationQueue(nextSession?.user?.id);}}/>}{notice && <div className="toast" role="status"><Check size={17}/>{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15}/></button></div>}
  </div>;
}


function LandingPage({onAuth,authMode,authOpen,onCloseAuth,onSignedIn}) {
  return <div className="public-landing">
    <header className="landing-nav"><a className="landing-brand" href="/" aria-label="EduEarn home"><span className="landing-mark">E</span><span><strong>EduEarn</strong><small>BY AXION CO.</small></span></a><div className="landing-nav-actions"><button className="landing-login" onClick={() => onAuth("login")}>Log in</button><button className="landing-signup" onClick={() => onAuth("signup")}>Sign up <ArrowRight size={15}/></button></div></header>
    <main>
      <section className="landing-hero"><img src="/eduearn-banner.svg" alt="Axion Co. presents EduEarn — Free Study Notes, Share Knowledge, Earn Together"/><div className="landing-hero-copy"><span className="eyebrow">LEARN · CREATE · GROW</span><h1>One community.<br/><em>Endless possibilities.</em></h1><p>Discover useful study resources, share what you know, and grow together with a community built around learning.</p><div className="landing-hero-actions"><button className="landing-signup large" onClick={() => onAuth("signup")}>Create your free account <ArrowRight size={16}/></button><button className="landing-login large" onClick={() => onAuth("login")}>I already have an account</button></div><span className="landing-trust">One email. One account. Your learning journey starts here.</span></div></section>
      <section className="landing-features"><div className="landing-section-heading"><span className="eyebrow">WHAT YOU CAN DO</span><h2>Everything starts with <em>learning.</em></h2><p>EduEarn brings learners and creators into one welcoming space.</p></div><div className="landing-feature-grid"><article><span className="landing-feature-icon"><BookOpen/></span><h3>Learn freely</h3><p>Explore study notes, courses, videos and useful resources shared by the community.</p></article><article><span className="landing-feature-icon"><UploadCloud/></span><h3>Share knowledge</h3><p>Publish original learning material and help someone understand something new.</p></article><article><span className="landing-feature-icon"><Sparkles/></span><h3>Grow together</h3><p>Build your creator profile, connect with learners and track your progress.</p></article></div></section>
      <section className="landing-bottom-cta"><div><span className="eyebrow">YOUR NEXT CHAPTER</span><h2>Ready to learn or share?</h2><p>Create one account and get started with EduEarn.</p></div><button className="landing-signup large" onClick={() => onAuth("signup")}>Get started <ArrowRight size={16}/></button></section>
    </main><footer className="landing-footer"><span>© 2026 Axion Co. · EduEarn</span><span>Free Study Notes · Share Knowledge · Earn Together</span></footer>
    {authOpen && <AuthModal initialMode={authMode} key={authMode} onClose={onCloseAuth} onSignedIn={onSignedIn}/>}
  </div>;
}

function PageHeading({eyebrow,title,italic,description}) {
  return <section className="page-heading"><div className="eyebrow">{eyebrow}</div><h1>{title}<br/><em>{italic}</em></h1><p>{description}</p></section>;
}
function ResourceSection({items,saved,liked,onSave,onLike,onCreator,onOpen,onDiscover,title,subtitle,empty}) {
  return <section className="resource-section"><div className="section-heading"><div><h2>{title}</h2><p>{subtitle}</p></div>{onDiscover && <button className="text-btn" onClick={onDiscover}>View all <ArrowRight size={15}/></button>}</div>{items.length ? <div className="resource-grid">{items.map(item => <article className="resource-card" key={item.id}><div className={"resource-cover "+item.color} style={item.thumbnail_url ? {backgroundImage:"url("+item.thumbnail_url+")",backgroundSize:"cover"} : undefined}><div className="cover-top"><span>{item.type}</span><button onClick={() => onSave(item.id)} aria-label={saved.includes(item.id) ? "Remove saved resource" : "Save resource"} className={saved.includes(item.id) ? "saved icon-btn" : "icon-btn"}><Bookmark size={17} fill={saved.includes(item.id) ? "currentColor" : "none"}/></button></div><div className="cover-symbol">{item.type === "Course" ? <GraduationCap/> : item.type === "Video" ? <PlayCircle/> : <FileText/>}</div><span className="cover-category">{item.category.toUpperCase()}</span></div><div className="resource-info"><div className="creator-line"><button type="button" className="creator-profile-link" onClick={() => item.creatorId && onCreator?.(item.creatorId)} disabled={!item.creatorId}><span className="creator-avatar">{item.creator.slice(0,1)}</span>{item.creator}</button><span className="resource-level">{item.level}</span></div><button type="button" className="resource-title-button" onClick={() => onOpen?.(item)}><h3>{item.title}</h3></button><p>{item.description}</p><div className="resource-bottom"><button type="button" className="resource-open-button" onClick={() => onOpen?.(item)}><Users size={14}/>{item.type} · View details</button><button onClick={() => onLike(item.id)} className={liked.includes(item.id) ? "liked like-btn" : "like-btn"} aria-label={liked.includes(item.id) ? "Unlike resource" : "Like resource"}><Heart size={15} fill={liked.includes(item.id) ? "currentColor" : "none"}/>{item.likes + (liked.includes(item.id) ? 0 : 0)}</button></div></div></article>)}</div> : <div className="empty-state"><Search size={24}/><strong>{empty || "No resources found."}</strong><span>Try changing your search or filters.</span></div>}</section>;
}

export default App;
