import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, BookOpen, Bookmark, Check, Compass, FileText,
  GraduationCap, Heart, Home, Layers3, Menu, PlayCircle, Plus, Search,
  ShieldCheck, BadgeCheck, Sparkles, UploadCloud, UserRound, Users, X, Pencil, Trash2, Settings, Mail, ChevronLeft, ChevronRight, LogOut, Bell, PanelLeftClose, PanelLeftOpen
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
  { id: "Profile", icon: UserRound }, { id: "Create", icon: Plus },
  { id: "About", icon: Layers3 }
];
const colorByType = { Course: "violet", Notes: "blue", PDF: "orange", Video: "green" };
const AXION_ADMIN_USER_ID = "ea8e77b4-c56f-4432-9c7b-8351e0ddf8d4";

const homeSuggestions = [
  { kicker: "DISCOVER", title: "Find something worth learning", description: "Explore notes, courses, videos and practical resources shared by the EduEarn community.", cta: "Explore resources", badge: "LEARN SOMETHING NEW", color: "blue", icon: GraduationCap, page: "Discover" },
  { kicker: "LEARN TOGETHER", title: "Discover helpful creators", description: "Find people sharing knowledge, follow their work and build your own learning routine.", cta: "Meet creators", badge: "GROW YOUR KNOWLEDGE", color: "violet", icon: Users, page: "Discover" },
  { kicker: "YOUR LEARNING SPACE", title: "Keep your learning organised", description: "Save useful resources and return to the ideas you want to explore further.", cta: "Open your profile", badge: "MAKE LEARNING YOURS", color: "green", icon: Bookmark, page: "Profile" }
];

function UsernameLabel({ username }) {
  const normalized = String(username || "").replace(/^@/, "").toLowerCase();
  const isVerifiedFounder = normalized === "madhavsharma";
  const label = (username || "username").replace(/^@/, "");
  return <span className="username-label"><span>@{label}</span>{isVerifiedFounder && <BadgeCheck className="username-verified-icon" size={16} aria-label="Verified founder" title="Verified founder"/>}</span>;
}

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
    categoryId: row.category_id || null,
    creator: row.creator?.display_name || "EduEarn creator",
    creatorId: row.creator?.id || null,
    creatorUsername: row.creator?.username || "",
    creatorAvatar: safeExternalUrl(row.creator?.avatar_url) || "",
    creatorBio: row.creator?.bio || "",
    creatorAccountType: row.creator?.account_type || "learner",
    description: row.description,
    created_at: row.created_at || null,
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
  const [discoverType, setDiscoverType] = useState("All");
  const [discoverSort, setDiscoverSort] = useState("newest");
  const [resources, setResources] = useState(sampleResources);
  const [saved, setSaved] = useState([]);
  const [liked, setLiked] = useState([]);
  const [learningActivity, setLearningActivity] = useState([]);
  const [learningTab, setLearningTab] = useState("Overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [profileEditOpen, setProfileEditOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showPublish, setShowPublish] = useState(false);
  const [notice, setNotice] = useState("");
  const [loadingResources, setLoadingResources] = useState(false);
  const [formBusy, setFormBusy] = useState(false);
  const [drafts, setDrafts] = useState([]);
  const [creatorEarnings, setCreatorEarnings] = useState([]);
  const [creatorAdEarnings, setCreatorAdEarnings] = useState([]);
  const [adEarningsLoading, setAdEarningsLoading] = useState(false);
  const [creatorPrices, setCreatorPrices] = useState([]);
  const [priceInputs, setPriceInputs] = useState({});
  const [priceBusyId, setPriceBusyId] = useState(null);
  const [earningsLoading, setEarningsLoading] = useState(false);
  const [creatorCategories, setCreatorCategories] = useState([]);
  const [draftsLoading, setDraftsLoading] = useState(false);
  const [editingDraftId, setEditingDraftId] = useState(null);
  const [editingPublished, setEditingPublished] = useState(false);
  const [deleteBusyId, setDeleteBusyId] = useState(null);
  const [isModerator, setIsModerator] = useState(false);
  const [reviewQueue, setReviewQueue] = useState([]);
  const [moderationBusyId, setModerationBusyId] = useState(null);
  const [profile, setProfile] = useState({ username: "", display_name: "", bio: "", avatar_url: "", account_type: "learner", contact_email: "" });
  const [accountType, setAccountType] = useState("learner");
  const [accountTypeBusy, setAccountTypeBusy] = useState(false);
  const [showContactEmail, setShowContactEmail] = useState(false);
  const [profileStats, setProfileStats] = useState({ published: 0, likes: 0, subscribers: 0 });
  const [profileBusy, setProfileBusy] = useState(false);
  const [creatorProfileResults, setCreatorProfileResults] = useState([]);
  const [publicCreator, setPublicCreator] = useState(null);
  const [creatorResources, setCreatorResources] = useState([]);
  const [creatorSubscriberCount, setCreatorSubscriberCount] = useState(0);
  const [subscribedToCreator, setSubscribedToCreator] = useState(false);
  const [subscriptionBusy, setSubscriptionBusy] = useState(false);
  const [creatorLoading, setCreatorLoading] = useState(false);
  const [resourceDetail, setResourceDetail] = useState(null);
  const [resourceDetailReturnPage, setResourceDetailReturnPage] = useState("Discover");
  const [form, setForm] = useState({ title: "", type: "notes", description: "", link: "", categoryId: "", storagePath: "" });
  const [selectedFile, setSelectedFile] = useState(null);
  const [session, setSession] = useState(null);
  const [emailVerified, setEmailVerified] = useState(() => (window.location.pathname === "/auth/confirm" || new URLSearchParams(window.location.search).get("auth") === "confirm") && (window.location.hash.includes("type=signup") || new URLSearchParams(window.location.search).get("verified") === "1"));
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("signup");
  const [profileSection, setProfileSection] = useState("Profile");
  const [darkMode, setDarkMode] = useState(() => { try { return localStorage.getItem("eduearn-theme") === "dark"; } catch { return false; } });
  const [passwordForm, setPasswordForm] = useState({ next: "", confirm: "" });
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordReauthSent, setPasswordReauthSent] = useState(false);
  const [passwordNonce, setPasswordNonce] = useState("");
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteEmailLinkSent, setDeleteEmailLinkSent] = useState(false);
  const [deleteEmailVerified, setDeleteEmailVerified] = useState(false);
  const [deleteChallengeId, setDeleteChallengeId] = useState("");
  const isAxionAdmin = session?.user?.id === AXION_ADMIN_USER_ID;

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 1000);
    return () => window.clearTimeout(timer);
  }, [notice]);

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
        .select("id,title,description,resource_type,source_url,storage_path,thumbnail_url,category_id,created_at,category:categories!resources_category_id_fkey(name),creator:profiles!resources_creator_id_fkey(id,username,display_name,bio,avatar_url,account_type)")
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
    const resourceIds = (data || []).map(row => row.id);
    const { data: priceRows } = resourceIds.length
      ? await supabase.from("resource_prices").select("resource_id,price_minor,currency,status").in("resource_id", resourceIds).eq("status", "active")
      : { data: [] };
    const pricesByResource = Object.fromEntries((priceRows || []).map(price => [price.resource_id, price]));
    const mapped = await Promise.all((data || []).map(async row => {
      let fileUrl = "";
      if (row.storage_path) {
        const { data: signed } = await supabase.storage.from("eduearn-private").createSignedUrl(row.storage_path, 3600);
        fileUrl = signed?.signedUrl || "";
      }
      return { ...mapResource(row, counts[row.id] || 0), sourceUrl: safeExternalUrl(row.source_url) || fileUrl, paidPrice: pricesByResource[row.id] || null };
    }));
    setResources(mapped);
    setLoadingResources(false);
  }

  async function loadCreatorEarnings(userId) {
    if (!supabase || !userId) { setCreatorEarnings([]); return; }
    setEarningsLoading(true);
    const { data, error } = await supabase
      .from("creator_earnings_summary")
      .select("currency,verified_net_minor,pending_minor,verified_event_count,pending_event_count")
      .eq("creator_id", userId);
    if (error) {
      setCreatorEarnings([]);
      setNotice("Your earnings summary is temporarily unavailable.");
    } else {
      setCreatorEarnings(data || []);
    }
    setEarningsLoading(false);
  }

  async function loadCreatorAdEarnings(userId) {
    if (!supabase || !userId) { setCreatorAdEarnings([]); return; }
    setAdEarningsLoading(true);
    const { data, error } = await supabase
      .from("creator_ad_earnings_summary")
      .select("currency,verified_creator_earning_minor,pending_creator_earning_minor,verified_event_count,pending_event_count")
      .eq("creator_id", userId);
    if (error) {
      setCreatorAdEarnings([]);
      setNotice("Your advertising earnings summary is temporarily unavailable.");
    } else {
      setCreatorAdEarnings(data || []);
    }
    setAdEarningsLoading(false);
  }

  async function loadCreatorDrafts(userId) {
    if (!supabase || !userId) { setDrafts([]); setCreatorPrices([]); return; }
    setDraftsLoading(true);
    const [{ data, error }, { data: cats }, { data: prices, error: pricesError }] = await Promise.all([
      supabase.from("resources").select("id,title,description,resource_type,source_url,storage_path,category_id,created_at,status").eq("creator_id", userId).in("status", ["draft", "pending_review", "rejected"]).order("created_at", { ascending: false }),
      supabase.from("categories").select("id,name").order("name"),
      supabase.from("resource_prices").select("resource_id,price_minor,currency,status").eq("creator_id", userId)
    ]);
    if (error) setNotice("We couldn't load your creator drafts. Please refresh and try again.");
    else setDrafts(data || []);
    if (pricesError) setNotice("Your paid-content settings could not be loaded.");
    else {
      setCreatorPrices(prices || []);
      setPriceInputs(current => {
        const next = { ...current };
        (prices || []).forEach(price => { if (next[price.resource_id] === undefined) next[price.resource_id] = (Number(price.price_minor) / 100).toFixed(2); });
        return next;
      });
    }
    setCreatorCategories(cats || []);
    setDraftsLoading(false);
  }

  async function saveResourcePrice(resourceId) {
    if (!supabase || !session?.user) { setAuthOpen(true); return; }
    if (!isAxionAdmin && profileStats.subscribers < 25) {
      setNotice("Paid content unlocks at 25 subscribers.");
      return;
    }
    const amount = Number(priceInputs[resourceId]);
    if (!Number.isFinite(amount) || amount < 1 || amount > 100000 || Math.round(amount * 100) !== amount * 100) {
      setNotice("Enter a valid INR price between ₹1 and ₹1,00,000, with up to two decimal places.");
      return;
    }
    setPriceBusyId(resourceId);
    const existing = creatorPrices.find(price => price.resource_id === resourceId);
    const payload = { resource_id: resourceId, creator_id: session.user.id, price_minor: Math.round(amount * 100), currency: "INR", status: "active" };
    const result = existing
      ? await supabase.from("resource_prices").update({ price_minor: payload.price_minor, currency: payload.currency, status: "active" }).eq("resource_id", resourceId)
      : await supabase.from("resource_prices").insert(payload);
    setPriceBusyId(null);
    if (result.error) {
      setNotice(result.error.message?.includes("25 subscribers") ? "Paid content unlocks at 25 subscribers." : "We couldn't activate this paid listing. Check that the resource is published and has a valid file or link.");
      return;
    }
    await loadCreatorDrafts(session.user.id);
    await loadResources();
    setNotice("Paid listing activated. Checkout is not enabled yet.");
  }

  async function pauseResourcePrice(resourceId) {
    if (!supabase || !session?.user) return;
    setPriceBusyId(resourceId);
    const { error } = await supabase.from("resource_prices").update({ status: "paused" }).eq("resource_id", resourceId);
    setPriceBusyId(null);
    if (error) { setNotice("We couldn't pause this paid listing."); return; }
    await loadCreatorDrafts(session.user.id);
    setNotice("Paid listing paused. Existing verified buyers retain access.");
  }

  async function loadModerationQueue(userId) {
    if (!supabase || !userId) { setIsModerator(false); setReviewQueue([]); return; }
    try {
      const { data: membership, error: membershipError } = await supabase
        .from("moderators").select("user_id").eq("user_id", userId).maybeSingle();
      if (membershipError) {
        setIsModerator(false);
        setReviewQueue([]);
        setNotice("We couldn't verify moderator access: " + membershipError.message);
        return;
      }
      if (!membership) { setIsModerator(false); setReviewQueue([]); return; }
      setIsModerator(true);
      const { data, error } = await supabase.from("resources")
        .select("id,title,description,resource_type,source_url,storage_path,category_id,created_at,category:categories!resources_category_id_fkey(name),creator:profiles!resources_creator_id_fkey(display_name)")
        .eq("status", "pending_review").order("created_at", { ascending: true });
      if (error) {
        setReviewQueue([]);
        setNotice("We couldn't load the moderation queue: " + error.message);
        return;
      }
      const queue = await Promise.all((data || []).map(async item => {
        let fileUrl = "";
        if (item.storage_path) {
          try {
            const { data: signed, error: signedError } = await supabase.storage.from("eduearn-private").createSignedUrl(item.storage_path, 900);
            if (!signedError) fileUrl = signed?.signedUrl || "";
          } catch (signedError) {
            console.warn("Moderator preview URL unavailable:", signedError);
          }
        }
        return { ...item, fileUrl };
      }));
      setReviewQueue(queue);
    } catch (error) {
      setReviewQueue([]);
      setNotice("We couldn't load the moderation queue. " + (error?.message || "Please refresh and try again."));
    }
  }

  async function openCreatorProfile(userId) {
    if (!supabase || !userId) return;
    setCreatorLoading(true);
    setPage("Creator");
    const [profileResult, resourcesResult, subscriptionsResult] = await Promise.all([
      supabase.from("profiles").select("id,username,display_name,bio,avatar_url,account_type,contact_email").eq("id", userId).maybeSingle(),
      supabase.from("resources").select("id,title,description,resource_type,source_url,storage_path,thumbnail_url,category_id,created_at,category:categories!resources_category_id_fkey(name),creator:profiles!resources_creator_id_fkey(id,username,display_name,bio,avatar_url,account_type)").eq("creator_id", userId).eq("status", "published").order("created_at", { ascending: false }),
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
    const [likesResult, pricesResult] = await Promise.all([
      ids.length ? supabase.from("resource_likes").select("resource_id").in("resource_id", ids) : Promise.resolve({ data: [] }),
      ids.length ? supabase.from("resource_prices").select("resource_id,price_minor,currency,status").in("resource_id", ids).eq("status", "active") : Promise.resolve({ data: [] })
    ]);
    const counts = (likesResult.data || []).reduce((acc, row) => {
      acc[row.resource_id] = (acc[row.resource_id] || 0) + 1;
      return acc;
    }, {});
    const pricesByResource = Object.fromEntries((pricesResult.data || []).map(price => [price.resource_id, price]));
    setPublicCreator(profileResult.data);
    const creatorItems = await Promise.all(rows.map(async row => {
      let fileUrl = "";
      if (row.storage_path) {
        const { data: signed } = await supabase.storage.from("eduearn-private").createSignedUrl(row.storage_path, 3600);
        fileUrl = signed?.signedUrl || "";
      }
      return { ...mapResource(row, counts[row.id] || 0), sourceUrl: safeExternalUrl(row.source_url) || fileUrl, paidPrice: pricesByResource[row.id] || null };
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
    if (!publicCreator || publicCreator.id === session.user.id || subscriptionBusy) return;
    setSubscriptionBusy(true);
    const wasSubscribed = subscribedToCreator;
    try {
      const result = wasSubscribed
        ? await supabase.from("creator_subscriptions").delete().eq("subscriber_id", session.user.id).eq("creator_id", publicCreator.id)
        : await supabase.from("creator_subscriptions").insert({ subscriber_id: session.user.id, creator_id: publicCreator.id });
      if (result.error) {
        setNotice("We couldn't update your subscription. Please try again.");
        return;
      }
      setSubscribedToCreator(!wasSubscribed);
      setCreatorSubscriberCount(count => Math.max(0, count + (wasSubscribed ? -1 : 1)));
    } catch {
      setNotice("We couldn't update your subscription. Please try again.");
    } finally {
      setSubscriptionBusy(false);
    }
  }

  async function loadProfileData(userId) {
    if (!supabase || !userId) {
      setProfile({ username: "", display_name: "", bio: "", avatar_url: "", account_type: "learner", contact_email: "" });
      setAccountType("learner");
      setShowContactEmail(false);
      setProfileStats({ published: 0, likes: 0, subscribers: 0 });
      return;
    }
    const [profileResult, publishedResult, likesResult, subscribersResult] = await Promise.all([
      supabase.from("profiles").select("username,display_name,bio,avatar_url,account_type,contact_email").eq("id", userId).maybeSingle(),
      supabase.from("resources").select("id", { count: "exact", head: true }).eq("creator_id", userId).eq("status", "published"),
      supabase.from("resource_likes").select("resource_id,resources!inner(creator_id)", { count: "exact", head: true }).eq("resources.creator_id", userId),
      supabase.from("creator_subscriptions").select("subscriber_id", { count: "exact", head: true }).eq("creator_id", userId)
    ]);
    if (profileResult.data) setProfile({
      username: profileResult.data.username || "",
      display_name: profileResult.data.display_name || "",
      bio: profileResult.data.bio || "",
      avatar_url: profileResult.data.avatar_url || "",
      account_type: profileResult.data.account_type || "learner",
      contact_email: profileResult.data.contact_email || ""
    });
    if (profileResult.data) {
      setAccountType(userId === AXION_ADMIN_USER_ID ? "creator" : (profileResult.data.account_type || "learner"));
      setShowContactEmail(!!profileResult.data.contact_email);
    }
    else if (profileResult.error) setNotice("We couldn't load your profile details.");
    setProfileStats({
      published: publishedResult.count || 0,
      likes: likesResult.count || 0,
      subscribers: subscribersResult.count || 0
    });
  }

  async function switchAccountType() {
    if (!supabase || !session?.user || isAxionAdmin || accountTypeBusy) return;
    const nextType = accountType === "creator" ? "learner" : "creator";
    setAccountTypeBusy(true);
    const { error } = await supabase.from("profiles").update({ account_type: nextType }).eq("id", session.user.id);
    setAccountTypeBusy(false);
    if (error) {
      setNotice("We couldn't switch your account type. Please try again.");
      return;
    }
    setAccountType(nextType);
    setProfile(current => ({ ...current, account_type: nextType }));
    if (page === "Create" || page === "Studio") setPage("Home");
    setSettingsOpen(false);
    setNotice(nextType === "creator" ? "You’re now using a Creator account." : "You’re now using a Learner account.");
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (!supabase || !session?.user) { setAuthOpen(true); return; }
    const username = profile.username.trim().replace(/^@/, "").toLowerCase();
    const displayName = profile.display_name.trim();
    const avatar = profile.avatar_url.trim() ? safeExternalUrl(profile.avatar_url.trim()) : null;
    const isModeratorAccount = session.user.id === AXION_ADMIN_USER_ID;
    if (!/^[a-z0-9_]{3,24}$/.test(username) && !(isModeratorAccount && username === "axion.co")) {
      setNotice(isModeratorAccount ? "Username must be 3–24 characters using letters, numbers or underscores, or the reserved Axion.co username." : "Username is required and must be 3–24 characters using letters, numbers or underscores.");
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
      username,
      display_name: displayName,
      bio: profile.bio.trim(),
      avatar_url: avatar,
      contact_email: showContactEmail ? (session.user.email || null) : null
    }).eq("id", session.user.id);
    setProfileBusy(false);
    if (error) {
      setNotice(error.code === "23505" ? "That username is already taken. Please choose another." : "We couldn't save your profile. Please check your details and try again.");
      return;
    }
    const savedAccountType = isAxionAdmin ? "creator" : (profile.account_type || "learner");
    setAccountType(savedAccountType);
    setProfile(current => ({ ...current, username, display_name: displayName, bio: current.bio.trim(), avatar_url: avatar || "", account_type: savedAccountType, contact_email: showContactEmail ? (session.user.email || "") : "" }));
    setProfileEditOpen(false);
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
    await loadLearningActivity(userId);
  }

  async function loadLearningActivity(userId) {
    if (!supabase || !userId) { setLearningActivity([]); return; }
    const { data, error } = await supabase.from("learning_progress")
      .select("resource_id,status,progress_percent,last_opened_at,completed_at,resources!inner(id,title,description,resource_type,source_url,storage_path,thumbnail_url,category_id,created_at,category:categories!resources_category_id_fkey(name),creator:profiles!resources_creator_id_fkey(id,username,display_name,bio,avatar_url,account_type))")
      .eq("user_id", userId).order("last_opened_at", { ascending: false }).limit(100);
    if (error) { setNotice("Your learning activity could not be loaded."); return; }
    const rows = await Promise.all((data || []).map(async row => {
      const resource = row.resources;
      let fileUrl = "";
      if (resource?.storage_path) {
        const { data: signed } = await supabase.storage.from("eduearn-private").createSignedUrl(resource.storage_path, 3600);
        fileUrl = signed?.signedUrl || "";
      }
      return { ...row, resource: { ...mapResource(resource), sourceUrl: safeExternalUrl(resource?.source_url) || fileUrl } };
    }));
    setLearningActivity(rows);
  }

  async function recordLearningActivity(resourceId) {
    if (!supabase || !session?.user?.id || !resourceId || String(resourceId).startsWith("sample-")) return;
    const openedAt = new Date().toISOString();
    const { error } = await supabase.from("learning_progress").upsert({ user_id: session.user.id, resource_id: resourceId, last_opened_at: openedAt }, { onConflict: "user_id,resource_id" });
    if (error) { setNotice("We couldn't update your recent learning activity."); return; }
    await loadLearningActivity(session.user.id);
  }

  async function markLearningCompleted(resourceId, completed = true) {
    if (!supabase || !session?.user?.id) { setAuthOpen(true); return; }
    const now = new Date().toISOString();
    const { error } = await supabase.from("learning_progress").upsert({ user_id: session.user.id, resource_id: resourceId, status: completed ? "completed" : "in_progress", progress_percent: completed ? 100 : 0, completed_at: completed ? now : null, last_opened_at: now }, { onConflict: "user_id,resource_id" });
    if (error) { setNotice("We couldn't update your learning status. Please try again."); return; }
    await loadLearningActivity(session.user.id);
    setNotice(completed ? "Marked as completed." : "Moved back to in progress.");
  }

  async function loadNotifications(userId) {
    if (!supabase || !userId) {
      setNotifications([]);
      return;
    }
    setNotificationsLoading(true);
    const { data, error } = await supabase
      .from("notifications")
      .select("id,type,title,message,resource_id,read_at,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(40);
    setNotificationsLoading(false);
    if (error) {
      setNotice("Your notifications could not be loaded. Please try again.");
      return;
    }
    setNotifications(data || []);
  }

  async function markNotificationRead(notificationId) {
    if (!supabase || !session?.user?.id) return;
    const readAt = new Date().toISOString();
    const { error } = await supabase.from("notifications")
      .update({ read_at: readAt })
      .eq("id", notificationId)
      .eq("user_id", session.user.id);
    if (error) {
      setNotice("We couldn't update that notification.");
      return;
    }
    setNotifications(current => current.map(item => item.id === notificationId ? { ...item, read_at: readAt } : item));
  }

  async function markAllNotificationsRead() {
    if (!supabase || !session?.user?.id) return;
    const readAt = new Date().toISOString();
    const { error } = await supabase.from("notifications")
      .update({ read_at: readAt })
      .eq("user_id", session.user.id)
      .is("read_at", null);
    if (error) {
      setNotice("We couldn't mark your notifications as read.");
      return;
    }
    setNotifications(current => current.map(item => item.read_at ? item : { ...item, read_at: readAt }));
  }

  async function clearAllNotifications() {
    if (!supabase || !session?.user?.id || !notifications.length || !window.confirm("Clear all your notifications? This cannot be undone.")) return;
    setNotificationsLoading(true);
    const { error } = await supabase.from("notifications").delete().eq("user_id", session.user.id);
    setNotificationsLoading(false);
    if (error) {
      setNotice("We couldn't clear your notifications. Please try again.");
      return;
    }
    setNotifications([]);
    setNotice("Your notifications have been cleared.");
  }

  async function openNotification(notification) {
    if (!notification.read_at) await markNotificationRead(notification.id);
    setNotificationsOpen(false);
    if (notification.type === "resource_submitted") {
      setPage("Moderation");
      loadModerationQueue(session?.user?.id);
    } else if (notification.type === "resource_approved") {
      await loadResources();
      go("Profile");
    } else if (notification.type === "resource_rejected") {
      go("Create");
    } else if (notification.type === "new_subscriber") {
      go("Profile");
    } else if (notification.resource_id) {
      const item = resources.find(resource => resource.id === notification.resource_id);
      if (item) openResourceDetail(item);
    }
  }

  useEffect(() => {
    if (session?.user?.id) loadNotifications(session.user.id);
    else setNotifications([]);
  }, [session?.user?.id]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      loadPersonalActivity(data.session?.user?.id);
      loadCreatorDrafts(data.session?.user?.id);
      loadCreatorEarnings(data.session?.user?.id);
      loadCreatorAdEarnings(data.session?.user?.id);
      loadModerationQueue(data.session?.user?.id);
      loadProfileData(data.session?.user?.id);
    });
    loadResources();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if ((window.location.pathname === "/auth/confirm" || new URLSearchParams(window.location.search).get("auth") === "confirm") && (_event === "SIGNED_IN" || window.location.hash.includes("type=signup"))) setEmailVerified(true);
      const authParams = new URLSearchParams(window.location.search);
      if (_event === "SIGNED_IN" && authParams.get("auth") === "delete-confirm" && authParams.get("challenge") && nextSession?.user?.id) {
        setDeleteChallengeId(authParams.get("challenge"));
        setDeleteEmailVerified(true);
        setDeleteEmailLinkSent(true);
        setDeleteConfirmed(false);
        setSettingsOpen(true);
        window.history.replaceState({}, "", "/");
        setNotice("Your email link was verified. Review the warning and confirm only if you want to permanently delete this account.");
      }
      if (_event === "PASSWORD_RECOVERY") {
        setAuthMode("recovery");
        setAuthOpen(true);
      }
      setSession(nextSession);
      loadPersonalActivity(nextSession?.user?.id);
      loadCreatorDrafts(nextSession?.user?.id);
      loadCreatorEarnings(nextSession?.user?.id);
      loadCreatorAdEarnings(nextSession?.user?.id);
      loadModerationQueue(nextSession?.user?.id);
      loadProfileData(nextSession?.user?.id);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const challenge = params.get("challenge");
    if (params.get("auth") === "delete-confirm" && challenge && session?.user?.id) {
      setDeleteChallengeId(challenge);
      setDeleteEmailVerified(true);
      setDeleteEmailLinkSent(true);
      setDeleteConfirmed(false);
      setSettingsOpen(true);
      window.history.replaceState({}, "", "/");
      setNotice("Your email link was verified. Review the warning and confirm only if you want to permanently delete this account.");
    }
  }, [session?.user?.id]);

  useEffect(() => {
    const term = query.trim().replace(/^@/, "");
    if (!supabase || !query.trim().startsWith("@") || term.length < 2) {
      setCreatorProfileResults([]);
      return;
    }
    let active = true;
    const searchProfiles = async () => {
      const { data } = await supabase.from("profiles")
        .select("id,username,display_name,bio,avatar_url")
        .ilike("username", term + "%")
        .eq("account_type", "creator")
        .limit(8);
      if (active) setCreatorProfileResults(data || []);
    };
    searchProfiles();
    return () => { active = false; };
  }, [query]);

  const myCreatorTier = profileStats.subscribers >= 100
    ? { name: "Full", share: "100%", storage: true, message: "Hosted uploads and full creator monetization tier." }
    : profileStats.subscribers >= 25
      ? { name: "Emerging", share: "50%", storage: false, message: "Eligible for the emerging creator share when ads and paid content launch." }
      : { name: "Starter", share: "0%", storage: false, message: "Reach 25 subscribers to unlock the emerging monetization tier." };

  const categories = useMemo(() => [...new Set(["All", "Creators", "Resources", "Courses", ...resources.map(item => item.category).filter(Boolean)])], [resources]);
  const discoverTypes = ["All", "Notes", "Course", "Video", "PDF", "Link", "Article", "Presentation", "Worksheet", "Quiz", "Audio", "Other"];
  const filtered = useMemo(() => resources.filter(item =>
    (category === "All" || category === "Resources" || (category === "Courses" ? String(item.type).toLowerCase() === "course" : ["Creators"].includes(category) ? false : item.category === category)) &&
    (discoverType === "All" || String(item.type).toLowerCase() === discoverType.toLowerCase()) &&
    [item.title, item.creator, item.description, item.category].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  ).sort((a, b) => {
    if (discoverSort === "oldest") return new Date(a.created_at || 0) - new Date(b.created_at || 0);
    if (discoverSort === "popular") return (b.likes || 0) - (a.likes || 0);
    return new Date(b.created_at || 0) - new Date(a.created_at || 0);
  }), [resources, category, discoverType, discoverSort, query]);
  const discoverCreators = useMemo(() => {
    const byId = new Map();
    resources.forEach(item => {
      if (!item.creatorId || item.creatorAccountType !== "creator") return;
      const current = byId.get(item.creatorId);
      if (!current) byId.set(item.creatorId, {
        id: item.creatorId, name: item.creator, username: item.creatorUsername,
        avatar: item.creatorAvatar, bio: item.creatorBio, publishedCount: 1
      });
      else current.publishedCount += 1;
    });
    const term = query.trim().replace(/^@/, "").toLowerCase();
    return [...byId.values()].filter(creator =>
      !term || [creator.name, creator.username, creator.bio].join(" ").toLowerCase().includes(term)
    );
  }, [resources, query]);

  const go = (id) => { setResourceDetailReturnPage(id === "Resource" ? resourceDetailReturnPage : id); if (id === "My Learning" && !session?.user) { setAuthOpen(true); return; } if (id === "Create" && accountType !== "creator" && !isAxionAdmin) { setNotice("Switch your account type to Creator in Settings to access the Creator dashboard."); setSettingsOpen(true); return; } setPage(id); if (id === "Profile") setProfileSection("Profile"); setResourceDetail(null); setQuery(""); setCategory("All"); setDiscoverType("All"); setDiscoverSort("newest"); setMobileOpen(false); setSearchOpen(false); setProfileEditOpen(false); };

  function openResourceDetail(item) {
    setResourceDetailReturnPage(page === "Resource" ? "Discover" : page);
    setResourceDetail(item);
    setPage("Resource");
    recordLearningActivity(item.id);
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
    const publishNow = event.nativeEvent?.submitter?.value === "publish";
    event.preventDefault();
    if (!session?.user || !supabase) { setAuthOpen(true); return; }
    if (!isAxionAdmin && selectedFile && profileStats.subscribers < 100) {
      setNotice("EduEarn-hosted uploads unlock at 100 subscribers. Please use a Google Drive, OneDrive or Dropbox link for now.");
      return;
    }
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
      status: editingPublished ? (isAxionAdmin ? "published" : "pending_review") : "draft",
      source_url: safeLink || null, storage_path: selectedFile ? null : (safeLink ? null : previousPath),
      category_id: form.categoryId || null
    };
    let resourceId = editingDraftId;
    let error = null;
    if (editingDraftId) {
      const updateQuery = supabase.from("resources").update(draftPayload).eq("id", editingDraftId).eq("creator_id", session.user.id);
      const result = editingPublished ? await updateQuery : await updateQuery.in("status", ["draft", "rejected"]);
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
            .eq("id", resourceId).eq("creator_id", session.user.id);
        }
      } else {
        const linked = await supabase.from("resources").update({ storage_path: path, source_url: null })
          .eq("id", resourceId).eq("creator_id", session.user.id);
        error = linked.error;
        if (error) await supabase.storage.from("eduearn-private").remove([path]);
      }
    }
    if (!error && publishNow && resourceId && !editingPublished) {
      const reviewResult = await supabase.from("resources").update({ status: isAxionAdmin ? "published" : "pending_review" }).eq("id", resourceId).eq("creator_id", session.user.id);
      error = reviewResult.error;
    }
    if (!error && previousPath && (selectedFile || safeLink)) {
      await supabase.storage.from("eduearn-private").remove([previousPath]);
    }
    setFormBusy(false);
    if (error) {
      setNotice("EduEarn couldn't save this resource: " + (error?.message || "Unknown storage or database error") + ". Check that you're signed in and the file is PDF, PNG or JPEG under 10 MB.");
      return;
    }
    setNotice(editingPublished ? (isAxionAdmin ? "Published resource updated." : "Changes submitted for moderation. The resource will return to Discover after approval.") : publishNow ? (isAxionAdmin ? "Published immediately. No moderation review was required." : "Your resource was submitted for review. It will appear in Discover and Home after approval.") : editingDraftId ? "Your draft has been updated." : "Your private draft has been saved. It is not public yet.");
    setShowPublish(false);
    setEditingDraftId(null);
    setEditingPublished(false);
    setSelectedFile(null);
    setForm({ title: "", type: "notes", description: "", link: "", categoryId: "", storagePath: "" });
    await Promise.all([loadCreatorDrafts(session.user.id), loadResources()]);
  }

  function openDraftEditor(draft) {
    setEditingDraftId(draft.id);
    setSelectedFile(null);
    setForm({ title: draft.title || "", type: draft.resource_type || "Notes", description: draft.description || "", link: draft.source_url || "", categoryId: draft.category_id || "", storagePath: draft.storage_path || "" });
    setEditingPublished(false);
    setShowPublish(true);
  }

  function openPublishedEditor(item) {
    setEditingDraftId(item.id);
    setEditingPublished(true);
    setSelectedFile(null);
    setForm({ title: item.title || "", type: String(item.type || "notes").toLowerCase(), description: item.description || "", link: item.storagePath ? "" : (item.sourceUrl || ""), categoryId: item.categoryId || "", storagePath: item.storagePath || "" });
    setShowPublish(true);
  }

  async function deletePublishedResource(item) {
    if (!session?.user || !supabase || !window.confirm("Delete this published resource? This cannot be undone.")) return;
    setDeleteBusyId(item.id);
    const { count, error: purchasesError } = await supabase.from("resource_purchases").select("id", { count: "exact", head: true }).eq("resource_id", item.id);
    if (purchasesError || (count || 0) > 0) { setDeleteBusyId(null); setNotice((count || 0) > 0 ? "This resource has purchase records and cannot be deleted." : "We couldn't verify purchase history, so the resource was not deleted."); return; }
    const priceResult = await supabase.from("resource_prices").delete().eq("resource_id", item.id).eq("creator_id", session.user.id);
    const deliveryResult = await supabase.from("resource_delivery_payload").delete().eq("resource_id", item.id).eq("creator_id", session.user.id);
    if (priceResult.error || deliveryResult.error) { const failure = priceResult.error || deliveryResult.error; setDeleteBusyId(null); setNotice("We couldn't remove associated records: " + failure.message + ". The resource was not deleted."); return; }
    const { error } = await supabase.from("resources").delete().eq("id", item.id).eq("creator_id", session.user.id);
    setDeleteBusyId(null);
    if (error) { setNotice("We couldn't delete this published resource. Please try again."); return; }
    if (item.storagePath) await supabase.storage.from("eduearn-private").remove([item.storagePath]);
    setResources(current => current.filter(resource => resource.id !== item.id));
    setLearningActivity(current => current.filter(entry => entry.resource_id !== item.id));
    setNotice("Published resource deleted.");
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


  async function changePassword(event) {
    event.preventDefault();
    if (isAxionAdmin) {
      setNotice("Password changes are unavailable here.");
      return;
    }
    if (!supabase || !session?.user?.email) {
      setNotice("Please sign in again before changing your password.");
      return;
    }
    if (passwordForm.next.length < 8 || passwordForm.next !== passwordForm.confirm) {
      setNotice(passwordForm.next.length < 8 ? "Your new password must be at least 8 characters long." : "The new password and confirmation do not match.");
      return;
    }
    setPasswordBusy(true);
    if (!passwordReauthSent) {
      const { error } = await supabase.auth.reauthenticate();
      setPasswordBusy(false);
      if (error) {
        setNotice(error.message || "We couldn't send the verification email. Please try again.");
        return;
      }
      setPasswordReauthSent(true);
      setNotice("A verification code has been sent to your email. Enter it below to confirm the password change.");
      return;
    }
    if (!passwordNonce.trim()) {
      setPasswordBusy(false);
      setNotice("Enter the verification code sent to your email.");
      return;
    }
    const { error } = await supabase.auth.updateUser({ email: session.user.email, password: passwordForm.next, nonce: passwordNonce.trim() });
    setPasswordBusy(false);
    if (error) {
      setNotice(error.message || "The verification code is invalid or expired. Request a new one.");
      return;
    }
    setPasswordForm({ next: "", confirm: "" });
    setPasswordNonce("");
    setPasswordReauthSent(false);
    setNotice("Your password has been changed successfully.");
  }

  async function requestAccountDeletionLink() {
    if (!supabase || !session?.user?.email) return;
    setDeleteBusy(true);
    const { data, error } = await supabase.functions.invoke("start-account-deletion");
    if (error || !data?.challenge_id) {
      setDeleteBusy(false);
      setNotice(error?.message || "We couldn't prepare a secure deletion link. Please try again.");
      return;
    }
    const redirectTo = window.location.origin + "/?auth=delete-confirm&challenge=" + encodeURIComponent(data.challenge_id);
    const { error: emailError } = await supabase.auth.signInWithOtp({
      email: session.user.email,
      options: { shouldCreateUser: false, emailRedirectTo: redirectTo }
    });
    setDeleteBusy(false);
    if (emailError) {
      setNotice(emailError.message || "We couldn't send the account deletion email.");
      return;
    }
    setDeleteChallengeId(data.challenge_id);
    setDeleteEmailLinkSent(true);
    setNotice("A secure account-deletion link has been sent. It can only authorize deletion for five minutes.");
  }

  async function deleteAccount(event) {
    event.preventDefault();
    if (!supabase || !session?.user || !deleteConfirmed || !deleteEmailVerified || !deleteChallengeId) return;
    setDeleteBusy(true);
    const { error } = await supabase.functions.invoke("delete-account", {
      body: { challenge_id: deleteChallengeId }
    });
    setDeleteBusy(false);
    if (error) {
      setNotice(error.message || "Your email verification may have expired. Request a new deletion link and try again.");
      return;
    }
    await supabase.auth.signOut({ scope: "local" });
    setSession(null);
    setSaved([]);
    setLiked([]);
    setDrafts([]);
    setIsModerator(false);
    setReviewQueue([]);
    setDeleteConfirmed(false);
    setDeleteEmailVerified(false);
    setDeleteChallengeId("");
    setDeleteEmailLinkSent(false);
    setSettingsOpen(false);
    loadProfileData(null);
    go("Home");
    setNotice("Your EduEarn account has been permanently deleted.");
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

  const myPublishedResources = useMemo(() => resources.filter(item => item.creatorId === session?.user?.id), [resources]);

  const visibleHomeResources = isSupabaseConfigured ? resources : sampleResources;

  const currentPath = window.location.pathname;
  const isEmailConfirmRoute = currentPath === "/auth/confirm" || new URLSearchParams(window.location.search).get("auth") === "confirm";
  if (isEmailConfirmRoute) return <main className="verification-page">
    <div className="verification-card">
      <div className={emailVerified ? "verification-icon success" : "verification-icon"}>{emailVerified ? <Check size={34}/> : <Mail size={34}/>}</div>
      <p className="eyebrow">EDUEARN ACCOUNT SECURITY</p>
      <h1>{emailVerified ? "You're verified!" : "Confirming your email"}</h1>
      <p>{emailVerified ? "Your email address has been verified successfully. Your EduEarn account is ready." : "If you just clicked your verification email, please wait a moment while we confirm your account. If this page remains unchanged, the link may have expired or already been used."}</p>
      {emailVerified ? <button className="primary-btn" type="button" onClick={async () => { if (supabase && session?.user) await supabase.auth.signOut(); setSession(null); setAuthMode("login"); setAuthOpen(true); window.history.replaceState({}, "", "/"); }}>Login to your account <ArrowRight size={17}/></button> : <button className="secondary-btn" type="button" onClick={() => { setAuthMode("signup"); setAuthOpen(true); }}>Back to EduEarn</button>}
      <a href="/" className="verification-home">Visit EduEarn</a>
    </div>
    {authOpen && <AuthModal initialMode={authMode} onClose={() => setAuthOpen(false)} onSignedIn={nextSession => { setSession(nextSession); loadPersonalActivity(nextSession?.user?.id); loadCreatorDrafts(nextSession?.user?.id); loadModerationQueue(nextSession?.user?.id); loadProfileData(nextSession?.user?.id); }}/>}
  </main>;
  const publicInfoMatch = currentPath.match(/^\/(about|privacy|terms|contact|help)\/?$/);
  if (publicInfoMatch) return <PublicInfoPage activeSection={publicInfoMatch[1]} onAuth={mode => { setAuthMode(mode); setAuthOpen(true); }} authOpen={authOpen} authMode={authMode} onCloseAuth={() => setAuthOpen(false)} onSignedIn={nextSession => { setSession(nextSession); loadPersonalActivity(nextSession?.user?.id); loadCreatorDrafts(nextSession?.user?.id); loadModerationQueue(nextSession?.user?.id); loadProfileData(nextSession?.user?.id); }} />;
  if (currentPath !== "/") return <NotFoundPage />;
  if (!session?.user) return <LandingPage onAuth={mode => { setAuthMode(mode); setAuthOpen(true); }} authMode={authMode} authOpen={authOpen} onCloseAuth={() => setAuthOpen(false)} onSignedIn={nextSession => { setSession(nextSession); loadPersonalActivity(nextSession?.user?.id); loadCreatorDrafts(nextSession?.user?.id); loadModerationQueue(nextSession?.user?.id); loadProfileData(nextSession?.user?.id); }} />;

  return <div className={sidebarCollapsed ? "app-shell sidebar-collapsed" : "app-shell"}>
    <a className="skip-to-content" href="#main-content">Skip to main content</a>
    <aside id="sidebar-navigation" className={mobileOpen ? "sidebar open" : "sidebar"}>
      <div className="brand"><div className="brand-mark">E</div><div><strong>EduEarn</strong></div><button className="mobile-close icon-btn" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
      <nav>{[...nav.slice(0,2), ...(accountType === "learner" ? [{ id: "My Learning", icon: BookOpen }] : []), ...nav.slice(2)].filter(({id}) => id !== "Create" || accountType === "creator" || isAxionAdmin).concat(isModerator ? [{ id: "Moderation", icon: ShieldCheck }] : []).map(({id, icon: Icon}) => <button key={id} title={id === "Moderation" ? "Moderate" : id === "Create" ? "Studio" : id} aria-label={id === "Moderation" ? "Moderate" : id === "Create" ? "Studio" : id} className={page === id ? "nav-item active" : "nav-item"} onClick={() => { if (id === "Moderation") { setPage("Moderation"); setMobileOpen(false); loadModerationQueue(session?.user?.id); } else go(id); }}><Icon size={18}/><span>{id === "Moderation" ? "Moderate" : id === "Create" ? "Studio" : id === "Admin" ? "Administration" : id}</span>{id === "Create" && <span className="nav-plus">+</span>}</button>)}</nav>
    </aside>
    {mobileOpen && <button className="mobile-sidebar-backdrop" aria-label="Close navigation menu" onClick={() => setMobileOpen(false)} />}

    <main className="main-area">
      <header className="topbar">
        <button type="button" className="topbar-menu icon-btn" onClick={() => { setMobileOpen(false); setSidebarCollapsed(value => !value); }} aria-label={sidebarCollapsed ? "Expand sidebar" : "Minimize sidebar"} title={sidebarCollapsed ? "Expand sidebar" : "Minimize sidebar"} aria-controls="sidebar-navigation" aria-expanded={!sidebarCollapsed}>{sidebarCollapsed ? <PanelLeftOpen size={20}/> : <PanelLeftClose size={20}/>}</button>
        <button className="topbar-brand" type="button" onClick={() => go("Home")} aria-label="EduEarn home">EduEarn</button>
        <nav className="topbar-page-actions" aria-label="Quick navigation">
          <button type="button" className={notificationsOpen ? "topbar-icon icon-btn active notification-trigger" : "topbar-icon icon-btn notification-trigger"} onClick={() => { setNotificationsOpen(true); loadNotifications(session?.user?.id); }} aria-label="Notifications" title="Notifications"><Bell size={19}/>{notifications.filter(item => !item.read_at).length > 0 && <span className="notification-count">{notifications.filter(item => !item.read_at).length > 99 ? "99+" : notifications.filter(item => !item.read_at).length}</span>}</button>
          <button type="button" className={settingsOpen ? "topbar-icon icon-btn active" : "topbar-icon icon-btn"} onClick={() => setSettingsOpen(true)} aria-label="Settings" title="Settings"><Settings size={19}/></button>
        </nav>
      </header>
      <div className="page-content" id="main-content" tabIndex="-1" aria-label={page + " page"}>
        {page === "Resource" && resourceDetail ? <section className="resource-detail-page">
          <button type="button" className="secondary-btn" onClick={() => { setResourceDetail(null); setPage(resourceDetailReturnPage || "Discover"); }}><ArrowRight size={15} style={{transform:"rotate(180deg)"}}/> Back to Discover</button>
          <article className="resource-detail-card">
            <div className={"resource-cover "+resourceDetail.color}><div className="cover-top"><span>{resourceDetail.type}</span></div><div className="cover-symbol">{resourceDetail.type === "Course" ? <GraduationCap/> : resourceDetail.type === "Video" ? <PlayCircle/> : <FileText/>}</div><span className="cover-category">{resourceDetail.category?.toUpperCase()}</span></div>
            <div className="resource-info">
              {resourceDetail.creatorAccountType !== "learner" && <div className="creator-line"><button type="button" className="creator-profile-link" onClick={() => resourceDetail.creatorId && openCreatorProfile(resourceDetail.creatorId)}><span className="creator-avatar">{resourceDetail.creator?.slice(0,1)}</span>{resourceDetail.creator}</button></div>}
              <h1>{resourceDetail.title}</h1><p>{resourceDetail.description}</p>
              {session?.user && <button type="button" className="secondary-btn learning-complete-action" onClick={() => markLearningCompleted(resourceDetail.id, !learningActivity.some(entry => entry.resource_id === resourceDetail.id && entry.status === "completed"))}>{learningActivity.some(entry => entry.resource_id === resourceDetail.id && entry.status === "completed") ? "Reopen learning" : "Mark as completed"}</button>}
              {resourceDetail.paidPrice ? <div className="paid-resource-checkout-notice">
                <strong>{new Intl.NumberFormat("en-IN",{style:"currency",currency:resourceDetail.paidPrice.currency || "INR"}).format(Number(resourceDetail.paidPrice.price_minor)/100)}</strong>
                <p>This is a paid resource. Secure checkout is not available yet, so no payment can be made and access cannot be purchased here.</p>
                <button type="button" className="secondary-btn" disabled>Purchases coming later</button>
              </div> : resourceDetail.sourceUrl ? <a className="primary-btn" href={resourceDetail.sourceUrl} target="_blank" rel="noopener noreferrer">Open learning resource <ArrowRight size={16}/></a> : <p className="creator-dashboard-empty">The creator has not added an accessible resource link.</p>}
            </div>
          </article>
        </section> : page === "Discover" ? <section className="discover-page">
          <div className="discover-search-wrap">
            <Search size={19} aria-hidden="true"/>
            <input
              type="text"
              aria-label="Search discover resources and creators"
              placeholder="Search creators, resources or topics..."
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
            {query && <button type="button" className="discover-search-clear" onClick={() => setQuery("")} aria-label="Clear search"><X size={17}/></button>}
          </div>
          <div className="discover-heading">
            <div><h1>{query.trim() ? "Search results" : "Discover"}</h1>{query.trim() && <p>Creators and published resources matching your search.</p>}</div>
          </div>
          <div className="discover-filters" aria-label="Filter published resources">
            <label>Category
              <select value={category} onChange={event => setCategory(event.target.value)}>
                {categories.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>Type
              <select value={discoverType} onChange={event => setDiscoverType(event.target.value)}>
                {discoverTypes.map(item => <option key={item} value={item === "All" ? "All" : item.toLowerCase()}>{item === "All" ? "All types" : item}</option>)}
              </select>
            </label>
            <label>Sort by
              <select value={discoverSort} onChange={event => setDiscoverSort(event.target.value)}>
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="popular">Most liked</option>
              </select>
            </label>
            {(category !== "All" || discoverType !== "All" || discoverSort !== "newest") && <button type="button" className="discover-reset-filters" onClick={() => {setCategory("All");setDiscoverType("All");setDiscoverSort("newest");}}>Reset filters</button>}
          </div>
          {query.trim().startsWith("@") && creatorProfileResults.length > 0 && <section className="discover-creators">
            <div className="discover-section-heading"><h2>Profiles</h2><span>{creatorProfileResults.length} matching</span></div>
            <div className="creator-discover-grid">
              {creatorProfileResults.map(creator => <button type="button" className="creator-discover-card" key={creator.id} onClick={() => openCreatorProfile(creator.id)}>
                {creator.avatar_url ? <img src={creator.avatar_url} alt="" className="creator-discover-avatar"/> : <span className="creator-discover-avatar creator-discover-initial">{(creator.display_name || "C").charAt(0).toUpperCase()}</span>}
                <span className="creator-discover-copy"><strong>{creator.display_name || creator.username}</strong><UsernameLabel username={creator.username}/><small>{creator.bio || "EduEarn creator"}</small></span>
                <span className="creator-discover-arrow"><ArrowRight size={16}/></span>
              </button>)}
            </div>
          </section>}
          {(discoverCreators.length > 0 || category === "Creators") && <section className="discover-creators">
            <div className="discover-section-heading"><h2>Creators to discover</h2><span>{discoverCreators.length} {discoverCreators.length === 1 ? "creator" : "creators"}</span></div>
            <div className="creator-discover-grid">
              {discoverCreators.map(creator => <button type="button" className="creator-discover-card" key={creator.id} onClick={() => openCreatorProfile(creator.id)}>
                {creator.avatar ? <img src={creator.avatar} alt="" className="creator-discover-avatar"/> : <span className="creator-discover-avatar creator-discover-initial">{(creator.name || "C").charAt(0).toUpperCase()}</span>}
                <span className="creator-discover-copy"><strong>{creator.name}</strong><span>@{creator.username || "creator"}</span><small>{creator.publishedCount} published {creator.publishedCount === 1 ? "resource" : "resources"}</small></span>
                <span className="creator-discover-arrow"><ArrowRight size={16}/></span>
              </button>)}
            </div>
          </section>}
          {category !== "Creators" && filtered.length > 0 && <ResourceSection
            title="Published resources"
            subtitle={query.trim() ? "Resources that match your search" : "Ideas, notes and learning resources shared by the community"}
            items={filtered}
            saved={saved}
            liked={liked}
            onSave={toggleSaved}
            onLike={toggleLiked}
            onCreator={openCreatorProfile}
            onOpen={openResourceDetail}
            empty="No published resources match this search."
          />}
          {query.trim() && discoverCreators.length === 0 && creatorProfileResults.length === 0 && filtered.length === 0 && <div className="discover-no-results"><Search size={26}/><h2>No results found</h2><p>We couldn't find creators or published resources for “{query.trim()}”. Try another name, topic or keyword.</p><button type="button" className="secondary-btn" onClick={() => setQuery("")}>Clear search</button></div>}
          {!query.trim() && discoverCreators.length === 0 && filtered.length === 0 && <div className="discover-no-results"><Compass size={26}/><h2>Nothing to discover yet</h2><p>When creators publish resources, their profiles and posts will appear here.</p></div>}
        </section> : page === "My Learning" ? <section className="my-learning-page">
          <div className="creator-dashboard-heading"><div><h1>My Learning</h1><p>Your personal space for saved resources, recent activity and learning progress.</p></div></div>
          <div className="learning-tabs">{["Overview","Saved","Liked","In progress","Completed","Recent"].map(tab => <button key={tab} type="button" className={learningTab === tab ? "filter-chip selected" : "filter-chip"} onClick={() => setLearningTab(tab)}>{tab}</button>)}</div>
          {(() => {
            const progressItems = learningActivity.filter(entry => entry.status === "in_progress");
            const completedItems = learningActivity.filter(entry => entry.status === "completed");
            const recentItems = learningActivity;
            const savedItems = resources.filter(item => saved.includes(item.id));
            const likedItems = resources.filter(item => liked.includes(item.id));
            const rows = learningTab === "Saved" ? savedItems : learningTab === "Liked" ? likedItems : learningTab === "In progress" ? progressItems.map(entry => entry.resource) : learningTab === "Completed" ? completedItems.map(entry => entry.resource) : learningTab === "Recent" ? recentItems.map(entry => entry.resource) : [...progressItems.map(entry => entry.resource), ...savedItems.filter(item => !progressItems.some(entry => entry.resource_id === item.id))];
            return <>
              {learningTab === "Overview" && <div className="learning-summary-grid"><div><span>In progress</span><strong>{progressItems.length}</strong></div><div><span>Completed</span><strong>{completedItems.length}</strong></div><div><span>Saved</span><strong>{savedItems.length}</strong></div><div><span>Liked</span><strong>{likedItems.length}</strong></div></div>}
              {rows.length ? <div className="learning-resource-list">{rows.map(item => {
                const progress = learningActivity.find(entry => entry.resource_id === item.id);
                return <article className="learning-resource-row" key={item.id}><div className={"creator-resource-icon "+item.color}>{item.type === "Video" ? <PlayCircle size={20}/> : <FileText size={20}/>}</div><div className="learning-resource-copy"><strong>{item.title}</strong><span>{item.type} · {item.category}</span>{progress && <small>{progress.status === "completed" ? "Completed" : "In progress"} · Last opened {new Date(progress.last_opened_at).toLocaleDateString()}</small>}</div><button type="button" className="secondary-btn" onClick={() => openResourceDetail(item)}>Open</button>{progress?.status === "completed" ? <button type="button" className="text-btn" onClick={() => markLearningCompleted(item.id, false)}>Reopen</button> : <button type="button" className="secondary-btn" onClick={() => markLearningCompleted(item.id, true)}>Mark complete</button>}</article>;
              })}</div> : <div className="empty-state"><BookOpen size={25}/><strong>{learningTab === "Overview" ? "Your learning space is ready" : "Nothing here yet"}</strong><span>{learningTab === "Overview" ? "Open a resource to start building your learning history." : "Explore resources and save, like or open them to see them here."}</span><button type="button" className="primary-btn" onClick={() => go("Discover")}>Discover resources <ArrowRight size={15}/></button></div>}
              {learningTab === "Overview" && <div className="learning-secondary-links"><span>Recently opened: {recentItems.length}</span><span>Completed learning: {completedItems.length}</span></div>}
            </>;
          })()}
        </section> : page === "Create" ? <section className="creator-dashboard">
          <div className="creator-dashboard-heading"><div><h1>Studio</h1><p>Create, organize and publish learning resources.</p></div><button className="primary-btn" type="button" onClick={() => { setEditingDraftId(null); setEditingPublished(false); setSelectedFile(null); setForm({title:"",type:"notes",description:"",link:"",categoryId:"",storagePath:""}); setShowPublish(true); }}><Plus size={16}/> Create new</button></div>
          <div className="creator-dashboard-stats">
            <div><span>Created drafts</span><strong>{drafts.filter(item => item.status === "draft" || item.status === "rejected").length}</strong></div>
            <div><span>In review</span><strong>{drafts.filter(item => item.status === "pending_review").length}</strong></div>
            <div><span>Published</span><strong>{myPublishedResources.length}</strong></div>
          </div>
          <section className="creator-dashboard-section creator-earnings-section" style={isAxionAdmin ? {display:"none"} : undefined}>
            <div className="creator-dashboard-section-head"><div><h2>Paid-content earnings</h2><p>Verified earnings from eligible paid resources.</p></div><span>{myCreatorTier.name + " tier"}</span></div>
            {earningsLoading ? <p className="creator-dashboard-empty">Loading earnings…</p> : creatorEarnings.length ? <div className="creator-dashboard-stats">
              {creatorEarnings.map(row => <div key={row.currency} className="creator-earnings-currency">
                <div><span>Verified earnings · {row.currency}</span><strong>{(Number(row.verified_net_minor || 0) / 100).toLocaleString("en-IN", { style: "currency", currency: row.currency })}</strong><small>{row.verified_event_count} verified events</small></div>
                <div><span>Pending review · {row.currency}</span><strong>{(Number(row.pending_minor || 0) / 100).toLocaleString("en-IN", { style: "currency", currency: row.currency })}</strong><small>{row.pending_event_count} pending events</small></div>
              </div>)}
            </div> : <p className="creator-dashboard-empty">No paid-content earnings have been recorded yet. Verified sales will appear here when checkout is launched.</p>}
            <p className="creator-dashboard-empty">These figures are records only, not withdrawable funds. Payouts are not enabled yet.</p>
          </section>
          <section className="creator-dashboard-section creator-earnings-section">
            <div className="creator-dashboard-section-head"><div><h2>Advertising earnings</h2><p>Progressive creator share based on your subscriber tier.</p></div><span>{profileStats.subscribers >= 5000 ? "60% creator share" : profileStats.subscribers >= 1000 ? "50% creator share" : profileStats.subscribers >= 500 ? "40% creator share" : profileStats.subscribers >= 100 ? "30% creator share" : profileStats.subscribers >= 25 ? "20% creator share" : "Not yet eligible"}</span></div>
            <p className="creator-dashboard-empty">Your current tier: {profileStats.subscribers >= 5000 ? "5,000+ subscribers" : profileStats.subscribers >= 1000 ? "1,000–4,999 subscribers" : profileStats.subscribers >= 500 ? "500–999 subscribers" : profileStats.subscribers >= 100 ? "100–499 subscribers" : profileStats.subscribers >= 25 ? "25–99 subscribers" : "0–24 subscribers"}. Shares apply only to eligible ad revenue attributed to your content, not all EduEarn advertising revenue.</p>
            {adEarningsLoading ? <p className="creator-dashboard-empty">Loading advertising earnings…</p> : creatorAdEarnings.length ? <div className="creator-dashboard-stats">
              {creatorAdEarnings.map(row => <div key={row.currency} className="creator-earnings-currency">
                <div><span>Verified ad earnings · {row.currency}</span><strong>{(Number(row.verified_creator_earning_minor || 0) / 100).toLocaleString("en-IN", { style: "currency", currency: row.currency })}</strong><small>{row.verified_event_count} verified events</small></div>
                <div><span>Pending ad earnings · {row.currency}</span><strong>{(Number(row.pending_creator_earning_minor || 0) / 100).toLocaleString("en-IN", { style: "currency", currency: row.currency })}</strong><small>{row.pending_event_count} pending events</small></div>
              </div>)}
            </div> : <p className="creator-dashboard-empty">No advertising earnings recorded yet. EduEarn has not connected an ad provider, so no ad revenue or payouts are being generated.</p>}
            <p className="creator-dashboard-empty">These are records only, not withdrawable funds. Advertising and payouts are not active.</p>
          </section>
          <section className="creator-dashboard-section"><div className="creator-dashboard-section-head"><div><h2>Created drafts</h2><p>Private work and submissions awaiting review.</p></div><span>{drafts.length}</span></div>
            {draftsLoading ? <p className="creator-dashboard-empty">Loading your drafts…</p> : drafts.length ? <div className="creator-resource-list">{drafts.map(item => <article className="creator-resource-row" key={item.id}><div className="creator-resource-icon"><FileText size={20}/></div><div className="creator-resource-copy"><strong>{item.title}</strong><span>{item.resource_type} · {item.status === "pending_review" ? "In review" : item.status === "rejected" ? "Needs changes" : "Draft"}</span></div>{item.status !== "pending_review" && <button type="button" className="secondary-btn" onClick={() => openDraftEditor(item)}>Edit</button>}</article>)}</div> : <p className="creator-dashboard-empty">You haven't created any drafts yet. Start with Create new.</p>}
          </section>
          <section className="creator-dashboard-section"><div className="creator-dashboard-section-head"><div><h2>Published</h2><p>Approved resources visible in Discover and the Home feed.</p></div><span>{myPublishedResources.length}</span></div>
            {myPublishedResources.length ? <div className="creator-resource-list">{myPublishedResources.map(item => {
              const price = creatorPrices.find(entry => entry.resource_id === item.id);
              return <article className="creator-resource-row" key={item.id}>
                <div className={"creator-resource-icon "+item.color}>{item.type === "Video" ? <PlayCircle size={20}/> : <FileText size={20}/>}</div>
                <div className="creator-resource-copy"><strong>{item.title}</strong><span>{item.type} · {item.category} · {item.likes} likes</span>
                  <div className="creator-price-controls">
                    <label>Paid price (INR)</label>
                    <input type="number" min="1" max="100000" step="0.01" placeholder="e.g. 99.00" value={priceInputs[item.id] || ""} onChange={event => setPriceInputs(current => ({ ...current, [item.id]: event.target.value }))} disabled={profileStats.subscribers < 25 || priceBusyId === item.id}/>
                    {price?.status === "active" ? <><span className="creator-price-status">Active · ₹{(Number(price.price_minor) / 100).toFixed(2)}</span><button type="button" className="secondary-btn" onClick={() => pauseResourcePrice(item.id)} disabled={priceBusyId === item.id}>Pause</button></> : <button type="button" className="secondary-btn" onClick={() => saveResourcePrice(item.id)} disabled={profileStats.subscribers < 25 || priceBusyId === item.id}>{priceBusyId === item.id ? "Saving…" : "Set paid price"}</button>}
                  </div>
                  {profileStats.subscribers < 25 && <small>Paid listings unlock at 25 subscribers.</small>}
                  {price && price.status !== "active" && <small>Listing paused. Its content remains protected.</small>}
                </div>
                <div className="creator-published-actions"><button type="button" className="secondary-btn" onClick={() => openResourceDetail(item)}>View</button><button type="button" className="secondary-btn" onClick={() => openPublishedEditor(item)}>Edit</button><button type="button" className="settings-delete-btn compact-delete" onClick={() => deletePublishedResource(item)} disabled={deleteBusyId === item.id}>{deleteBusyId === item.id ? "Deleting…" : "Delete"}</button></div>
              </article>;
            })}</div> : <p className="creator-dashboard-empty">Approved resources will appear here and become visible in the community feed.</p>}
          </section></section> : page === "Moderation" && isModerator ? <section className="creator-dashboard moderation-dashboard">
          <div className="creator-dashboard-heading"><div><span className="eyebrow">EDUEARN TRUST & SAFETY</span><h1>Moderation dashboard</h1><p>Review creator submissions before they become visible to learners.</p></div><button className="secondary-btn" type="button" onClick={() => loadModerationQueue(session?.user?.id)}><ShieldCheck size={16}/> Refresh queue</button></div>
          <div className="creator-dashboard-stats">
            <div><span>Awaiting review</span><strong>{reviewQueue.length}</strong></div>
            <div><span>Moderator access</span><strong>Active</strong></div>
          </div>
          <section className="creator-dashboard-section">
            <div className="creator-dashboard-section-head"><div><h2>Review queue</h2><p>Approve appropriate learning resources or reject submissions that need changes.</p></div><span>{reviewQueue.length}</span></div>
            {reviewQueue.length ? <div className="creator-resource-list">{reviewQueue.map(item => <article className="creator-resource-row moderation-resource-row" key={item.id}>
              <div className="creator-resource-icon"><FileText size={20}/></div>
              <div className="creator-resource-copy">
                <strong>{item.title}</strong>
                <span>{item.resource_type} · {item.category?.name || "Uncategorized"} · By {item.creator?.display_name || "EduEarn creator"}</span>
                {item.description && <p>{item.description}</p>}
                {(item.fileUrl || item.source_url) && <a href={item.fileUrl || item.source_url} target="_blank" rel="noopener noreferrer">Preview submitted resource <ArrowRight size={14}/></a>}
                <small>Submitted {item.created_at ? new Date(item.created_at).toLocaleString() : "date unavailable"}</small>
              </div>
              <div className="moderation-actions">
                <button type="button" className="primary-btn" disabled={moderationBusyId === item.id} onClick={() => moderateResource(item.id, "published")}>{moderationBusyId === item.id ? "Saving…" : "Approve"}</button>
                <button type="button" className="secondary-btn" disabled={moderationBusyId === item.id} onClick={() => moderateResource(item.id, "rejected")}>Reject</button>
              </div>
            </article>)}</div> : <div className="profile-posts-empty"><ShieldCheck size={25}/><h3>Queue is clear</h3><p>There are no resources waiting for moderation right now. When a creator submits one for review, it will appear here.</p></div>}
          </section>
        </section> : page === "Creator" ? <section className="profile-page public-creator-page">
          {creatorLoading ? <p className="creator-dashboard-empty">Loading creator profile…</p> : publicCreator && <>
            <div className="profile-overview">
              {publicCreator.avatar_url ? <img className="profile-avatar-large" src={publicCreator.avatar_url} alt="Profile picture"/> : <div className="profile-avatar-large">{(publicCreator.display_name || publicCreator.username || "C").charAt(0).toUpperCase()}</div>}
              <div className="profile-identity"><h1>{publicCreator.display_name || publicCreator.username}</h1><p><UsernameLabel username={publicCreator.username}/></p><span className="profile-account-badge">{publicCreator.username?.toLowerCase() === "axion.co" ? "Admin" : "Creator"}</span>{publicCreator.bio && <p className="profile-bio">{publicCreator.bio}</p>}</div>
            </div>
            <div className="profile-stats-row"><div><strong>{creatorResources.length}</strong><span>Posts</span></div><div><strong>{creatorResources.reduce((n,item)=>n+(item.likes||0),0)}</strong><span>Likes</span></div><div><strong>{creatorSubscriberCount}</strong><span>Subscribers</span></div></div>
            {session?.user?.id !== publicCreator.id && <div className="profile-actions">{publicCreator.username?.toLowerCase() !== "axion.co" && <button className={subscribedToCreator ? "creator-subscribe-btn is-subscribed" : "creator-subscribe-btn"} type="button" onClick={toggleCreatorSubscription} disabled={subscriptionBusy} aria-pressed={subscribedToCreator} aria-busy={subscriptionBusy} aria-label={subscribedToCreator ? "Unsubscribe from creator" : "Subscribe to creator"}>{subscriptionBusy ? <span className="creator-subscribe-label">Updating...</span> : subscribedToCreator ? <><Check size={16}/><span className="creator-subscribe-label">Subscribed</span></> : <><Plus size={16}/><span className="creator-subscribe-label">Subscribe</span></>}</button>}{publicCreator.contact_email && <a className="creator-contact-btn" href={"mailto:"+encodeURIComponent(publicCreator.contact_email)}><Mail size={17}/> <span>Contact</span></a>}</div>}
            <section className="profile-posts"><div className="profile-posts-heading"><div><h2>Published</h2></div><span>{creatorResources.length} posts</span></div>
              {creatorResources.length ? <div className="profile-post-grid">{creatorResources.map(item => <article className="profile-post-card" key={item.id}><button type="button" className="profile-post-open" onClick={()=>openResourceDetail(item)}><div className={"profile-post-cover "+item.color}><FileText size={30}/><span>{item.type}</span></div><div className="profile-post-info"><strong>{item.title}</strong><span>{item.category}</span><small>{item.likes} likes</small></div></button></article>)}</div> : <p className="creator-dashboard-empty">This creator hasn't published any resources yet.</p>}
            </section>
          </>}
        </section> : page === "Profile" ? <section className="profile-page">
          <div className="profile-overview">
            {profile.avatar_url
              ? <img className="profile-avatar-large" src={profile.avatar_url} alt="Profile picture" />
              : <div className="profile-avatar-large" role="img" aria-label="Profile initial">{(profile.display_name || session.user.user_metadata?.display_name || session.user.email || "U").trim().charAt(0).toUpperCase()}</div>}
            <div className="profile-identity">
              <h1>{profile.display_name || session.user.user_metadata?.display_name || "Your name"}</h1>
              <p><UsernameLabel username={profile.username || "username"}/></p><span className="profile-account-badge">{isAxionAdmin ? "Admin" : profile.account_type === "creator" ? "Creator" : "Learner"}</span>
              {profile.bio?.trim() && <p className="profile-bio">{profile.bio}</p>}
            </div>
          </div>
          <div className="profile-stats-row">
            <div><strong>{profileStats.published}</strong><span>Posts</span></div>
            <div><strong>{profileStats.likes}</strong><span>Likes</span></div>
            <div><strong>{profileStats.subscribers}</strong><span>Subscribers</span></div>
          </div>
          <div className="profile-actions">
            {!isAxionAdmin && <button className="primary-btn" type="button" onClick={() => setProfileEditOpen(true)}><Pencil size={16}/> Edit profile</button>}
            <button className="secondary-btn" type="button" onClick={signOut}><LogOut size={16}/> Logout</button>
          </div>
          <section className="profile-posts">
            <div className="profile-posts-heading"><div><h2>Published</h2></div><span>{myPublishedResources.length} {myPublishedResources.length === 1 ? "post" : "posts"}</span></div>
            {myPublishedResources.length ? <div className="profile-post-grid">
              {myPublishedResources.map(item => <article className="profile-post-card" key={item.id}>
                <button type="button" className="profile-post-open" onClick={() => openResourceDetail(item)}>
                  <div className={"profile-post-cover "+item.color} style={item.thumbnail_url ? {backgroundImage:"url("+item.thumbnail_url+")",backgroundSize:"cover",backgroundPosition:"center"} : undefined}>
                    {item.type === "Video" ? <PlayCircle size={31}/> : item.type === "Course" ? <GraduationCap size={31}/> : <FileText size={31}/>}
                    <span>{item.type}</span>
                  </div>
                  <div className="profile-post-info"><strong>{item.title}</strong><span>{item.category}</span><small>{item.likes} likes</small></div>
                </button>
              </article>)}
            </div> : <div className="profile-posts-empty"><Layers3 size={25}/><h3>No published posts yet</h3><p>When your resources are approved and published, they’ll appear here like your posts on a social profile.</p><button type="button" className="primary-btn" onClick={() => go("Create")}>Create a resource <Plus size={15}/></button></div>}
          </section></section> : page === "Home" ? <section className="home-page learner-home">
          <section className="home-featured-section" aria-label="Suggestions to get started with EduEarn">
            <div className="home-featured-heading"><div><h1>Home</h1></div><div className="home-featured-controls"><button type="button" className="icon-btn" onClick={() => setActiveSlide(index => (index - 1 + homeSuggestions.length) % homeSuggestions.length)} aria-label="Previous suggestion"><ChevronLeft size={18}/></button><button type="button" className="icon-btn" onClick={() => setActiveSlide(index => (index + 1) % homeSuggestions.length)} aria-label="Next suggestion"><ChevronRight size={18}/></button></div></div>
            {(() => { const suggestion = homeSuggestions[activeSlide % homeSuggestions.length]; const SuggestionIcon = suggestion.icon; return <button type="button" className="home-featured-card" onClick={() => go(suggestion.page)}>
              <div className={"home-featured-art " + suggestion.color}>
                <span className="home-featured-badge"><Sparkles size={13}/> {suggestion.badge}</span>
                <div className="home-featured-copy"><span>{suggestion.kicker}</span><h2>{suggestion.title}</h2><p>{suggestion.description}</p><span className="home-featured-cta">{suggestion.cta} <ArrowRight size={15}/></span></div>
                <div className="home-featured-icon"><SuggestionIcon size={56}/></div>
              </div>
            </button>; })()}
            <div className="home-featured-dots" aria-label="Choose a suggestion">{homeSuggestions.map((item,index) => <button key={item.page} type="button" className={index === activeSlide ? "active" : ""} onClick={() => setActiveSlide(index)} aria-label={"Show " + item.title}/>)}</div>
          </section>
          <ResourceSection title="Explore learning resources" subtitle="" items={visibleHomeResources} saved={saved} liked={liked} onSave={toggleSaved} onLike={toggleLiked} onCreator={openCreatorProfile} onOpen={openResourceDetail} onDiscover={() => go("Discover")} empty="New learning resources will appear here as creators publish them."/>
        </section> : <PublicInfoPage/>}
      </div>
      {profileEditOpen && <div className="modal-backdrop" onClick={() => setProfileEditOpen(false)}>
        <form className="publish-modal auth-modal profile-edit-modal" onSubmit={async event => { await saveProfile(event); }} onClick={event => event.stopPropagation()}>
          <div className="modal-head"><div><span className="eyebrow">YOUR ACCOUNT</span><h2>Edit profile</h2></div><button type="button" className="icon-btn" onClick={() => setProfileEditOpen(false)} aria-label="Close"><X/></button></div>
          <label>Name<input required maxLength="60" value={profile.display_name} onChange={event => setProfile(current => ({...current,display_name:event.target.value}))} placeholder="Your name"/></label>
          <label>Username<input required minLength="3" maxLength="24" pattern="[A-Za-z0-9_]{3,24}" autoCapitalize="none" value={profile.username} onChange={event => setProfile(current => ({...current,username:event.target.value.toLowerCase()}))} placeholder="your_username"/></label>
          <label>Profile picture URL (optional)<input type="url" value={profile.avatar_url} onChange={event => setProfile(current => ({...current,avatar_url:event.target.value}))} placeholder="https://..."/></label>
          <label>Bio (optional)<textarea rows="3" maxLength="280" value={profile.bio} onChange={event => setProfile(current => ({...current,bio:event.target.value}))} placeholder="A little about you"/></label>
          <label className="settings-confirm-check"><input type="checkbox" checked={showContactEmail} onChange={event => setShowContactEmail(event.target.checked)}/><span>Show my signup email as a public Contact option on my profile. People who view my profile can email me.</span></label>
          <button className="primary-btn full-btn" type="submit" disabled={profileBusy}>{profileBusy ? "Saving…" : "Save changes"} <ArrowRight size={16}/></button>
        </form>
      </div>}
    </main>
    <nav className="mobile-bottom-nav" aria-label="Primary navigation">
      {[
        { id: "Home", icon: Home },
        { id: "Discover", icon: Compass },
        ...(accountType === "learner" ? [{ id: "My Learning", icon: BookOpen }] : (accountType === "creator" || isAxionAdmin ? [{ id: "Create", icon: Plus }] : [])),
        { id: "Profile", icon: UserRound },
        ...(isModerator ? [{ id: "Moderation", icon: ShieldCheck }] : [{ id: "About", icon: Layers3 }])
      ].map(({id, icon: Icon}) => <button key={id} type="button" className={page === id ? "mobile-bottom-item active" : "mobile-bottom-item"} aria-current={page === id ? "page" : undefined} onClick={() => { if (id === "Moderation") { setPage("Moderation"); loadModerationQueue(session?.user?.id); } else go(id); }}><Icon size={20}/><span>{id === "Create" ? "Studio" : id === "My Learning" ? "Learning" : id === "Moderation" ? "Review" : id}</span></button>)}
    </nav>
    {settingsOpen && <div className="modal-backdrop" onClick={() => setSettingsOpen(false)}>
      <section className="publish-modal auth-modal settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={event => event.stopPropagation()}>
        <div className="modal-head"><div><h2 id="settings-title">Settings</h2></div><button type="button" className="icon-btn" onClick={() => setSettingsOpen(false)} aria-label="Close settings"><X/></button></div>
        {!isAxionAdmin && <div className="settings-group settings-account-type">
          <h3>Account type</h3>
          <p>{accountType === "creator" ? "You’re using a Creator account. Switch to Learner if you mainly want to explore and save resources." : "You’re using a Learner account. Switch to Creator when you’re ready to publish and share learning resources."}</p>
          <div className="settings-theme-option"><span><strong>{accountType === "creator" ? "Creator account" : "Learner account"}</strong><small>{accountType === "creator" ? "Creator tools and Studio are enabled." : "Learning, discovery and saved resources are enabled."}</small></span><button type="button" className="secondary-btn" disabled={accountTypeBusy} onClick={switchAccountType}>{accountTypeBusy ? "Switching…" : accountType === "creator" ? "Switch to Learner" : "Switch to Creator"}</button></div>
        </div>}
        <div className="settings-group"><h3>Appearance</h3><p>Choose how EduEarn looks on this device.</p><div className="settings-theme-option"><span><strong>Dark mode</strong><small>Use a darker colour scheme across EduEarn.</small></span><button type="button" className={darkMode ? "theme-switch is-on" : "theme-switch"} role="switch" aria-checked={darkMode} aria-label="Toggle dark mode" onClick={() => setDarkMode(value => !value)}><span className="theme-switch-thumb"/></button></div></div>
        {!isAxionAdmin && <div className="settings-group settings-security-group">
          <h3>Change password</h3>
          <p>Verify your email before changing your password. A one-time verification code will be sent to your account email.</p>
          <form className="settings-form" onSubmit={changePassword}>
            <label>New password<input type="password" autoComplete="new-password" minLength="8" required value={passwordForm.next} onChange={event => setPasswordForm(current => ({...current,next:event.target.value}))} placeholder="Enter new password"/></label>
            <label>Confirm new password<input type="password" autoComplete="new-password" minLength="8" required value={passwordForm.confirm} onChange={event => setPasswordForm(current => ({...current,confirm:event.target.value}))} placeholder="Confirm new password"/></label>
            {passwordReauthSent && <label>Email verification code<input type="text" inputMode="numeric" autoComplete="one-time-code" required value={passwordNonce} onChange={event => setPasswordNonce(event.target.value)} placeholder="Enter the code from your email"/></label>}
            <button className="primary-btn full-btn" type="submit" disabled={passwordBusy}>{passwordBusy ? "Please wait…" : passwordReauthSent ? "Verify & update password" : "Send email verification"} <ArrowRight size={16}/></button>
            {passwordReauthSent && <button className="text-btn" type="button" onClick={() => { setPasswordNonce(""); setPasswordReauthSent(false); }}>Send a new verification code</button>}
          </form>
        </div>}
{!isAxionAdmin && <div className="settings-group settings-danger-group">
          <h3>Delete account</h3>
          <p>Permanently delete your EduEarn account and profile. You must first verify ownership through a link sent to your signup email. The deletion authorization expires after five minutes.</p>
          <div className="settings-form">
            {!deleteEmailVerified ? <>
              {deleteEmailLinkSent && <p className="auth-field-hint">Check your inbox and open the secure deletion link. If it expires, request a new one.</p>}
              <button className="secondary-btn" type="button" onClick={requestAccountDeletionLink} disabled={deleteBusy}>{deleteBusy ? "Sending secure link…" : deleteEmailLinkSent ? "Resend deletion link" : "Email me a verification link"} <Mail size={16}/></button>
            </> : <>
              <p className="auth-field-hint">Email verified. This account is authorized for deletion for a limited time.</p>
              <label className="settings-confirm-check"><input type="checkbox" checked={deleteConfirmed} onChange={event => setDeleteConfirmed(event.target.checked)}/><span>I understand that deleting my account is permanent and cannot be undone.</span></label>
              <button className="settings-delete-btn" type="button" onClick={deleteAccount} disabled={deleteBusy || !deleteConfirmed}>{deleteBusy ? "Deleting account…" : "Permanently delete account"} <Trash2 size={16}/></button>
            </>}
          </div>
        </div>}
      </section>
    </div>}
    {notificationsOpen && <div className="modal-backdrop" onClick={() => setNotificationsOpen(false)}>
      <section className="publish-modal auth-modal notifications-modal" role="dialog" aria-modal="true" aria-labelledby="notifications-title" onClick={event => event.stopPropagation()}>
        <div className="modal-head notification-modal-head"><div><h2 id="notifications-title">Notifications</h2><p>{notifications.filter(item => !item.read_at).length ? notifications.filter(item => !item.read_at).length + " unread" : "Your recent EduEarn activity"}</p></div><div className="notification-modal-actions">{notifications.some(item => !item.read_at) && <button type="button" className="text-btn" onClick={markAllNotificationsRead}>Mark all read</button>}{notifications.length > 0 && <button type="button" className="text-btn" onClick={clearAllNotifications}>Clear all</button>}<button type="button" className="icon-btn" onClick={() => setNotificationsOpen(false)} aria-label="Close notifications"><X/></button></div></div>
        {notificationsLoading ? <div className="notifications-empty"><span className="notifications-empty-icon"><Bell size={24}/></span><h3>Loading notifications</h3><p>Checking your latest EduEarn activity…</p></div> : notifications.length ? <div className="notifications-list">{notifications.map(item => <button type="button" key={item.id} className={item.read_at ? "notification-item" : "notification-item unread"} onClick={() => openNotification(item)}><span className="notification-item-icon">{item.type === "resource_submitted" ? <ShieldCheck size={18}/> : item.type === "new_subscriber" ? <Users size={18}/> : <BookOpen size={18}/>}</span><span className="notification-item-copy"><strong>{item.title}</strong><span>{item.message}</span><small>{new Date(item.created_at).toLocaleString()}</small></span>{!item.read_at && <span className="notification-unread-dot" aria-label="Unread"/>}</button>)}</div> : <div className="notifications-empty"><span className="notifications-empty-icon"><Bell size={24}/></span><h3>You’re all caught up</h3><p>Updates about resource reviews and new subscribers will appear here.</p></div>}
      </section>
    </div>}
    {showPublish && <div className="modal-backdrop" onClick={() => setShowPublish(false)}><form className="publish-modal auth-modal creator-create-modal" onSubmit={submit} onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">{isAxionAdmin ? "OFFICIAL CONTENT" : "CREATOR STUDIO"}</span><h2>{editingDraftId ? "Edit resource" : isAxionAdmin ? "Create official resource" : "Create new resource"}</h2></div><button type="button" className="icon-btn" onClick={() => { setShowPublish(false); setEditingDraftId(null); setEditingPublished(false); }} aria-label="Close"><X/></button></div><label>Title<input required minLength="3" maxLength="140" value={form.title} onChange={e => setForm({...form,title:e.target.value})} placeholder="Give your resource a clear title"/></label><label>Description<textarea required maxLength="1000" rows="4" value={form.description} onChange={e => setForm({...form,description:e.target.value})} placeholder="Explain what learners will find in this resource"/></label><label>Type<select value={form.type} onChange={e => setForm({...form,type:e.target.value})}><option value="notes">Notes</option><option value="course">Course</option><option value="video">Video</option><option value="pdf">PDF</option><option value="link">Link</option><option value="other">Other</option></select></label><label>Category (optional)<select value={form.categoryId} onChange={e => setForm({...form,categoryId:e.target.value})}><option value="">Choose a category</option>{creatorCategories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>{!isAxionAdmin && <div className="creator-tier-notice"><strong>{myCreatorTier.name} creator tier · {profileStats.subscribers} subscribers</strong><p>{myCreatorTier.message}</p>{myCreatorTier.storage ? <p>EduEarn-hosted storage is unlocked for your account.</p> : <p>{Math.max(0, 100 - profileStats.subscribers)} more subscribers until hosted uploads unlock.</p>}</div> }<div className="creator-upload-choice"><label>Paste a resource link<input type="url" value={form.link} onChange={e => {setForm({...form,link:e.target.value});if(e.target.value)setSelectedFile(null);}} placeholder="Google Drive, OneDrive, Dropbox or another https:// link"/></label>{(isAxionAdmin || myCreatorTier.storage) ? <><span>OR</span><label>Add a file (PDF, PNG or JPEG · max 10 MB)<input type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={e => {setSelectedFile(e.target.files?.[0] || null);if(e.target.files?.[0])setForm({...form,link:""});}}/></label></> : <p className="modal-disclaimer">EduEarn file uploads unlock at 100 subscribers. For now, share a cloud-drive link and check its viewer permissions.</p>}</div>{form.storagePath && !selectedFile && !form.link && <p className="modal-disclaimer">Existing file attached. Add a new file or link to replace it.</p>}{selectedFile && <p className="modal-disclaimer">Selected file: {selectedFile.name}</p>}<div className="creator-create-actions">{!editingPublished && <button className="secondary-btn" type="submit" value="draft" disabled={formBusy}>{formBusy ? "Saving…" : "Save as draft"}</button>}<button className="primary-btn" type="submit" value="publish" disabled={formBusy}>{formBusy ? "Saving…" : editingPublished ? (isAxionAdmin ? "Save changes" : "Save & resubmit for review") : isAxionAdmin ? "Publish" : "Submit for review"} <ArrowRight size={16}/></button></div>{!isAxionAdmin && <p className="modal-disclaimer">Published resources are reviewed by a moderator before appearing in Discover and the Home feed.</p>}</form></div>}
    {authOpen && <AuthModal initialMode={authMode} onClose={() => setAuthOpen(false)} onSignedIn={nextSession => {setSession(nextSession);loadPersonalActivity(nextSession?.user?.id);loadCreatorDrafts(nextSession?.user?.id);loadModerationQueue(nextSession?.user?.id);}}/>}{notice && <div className="toast" role="status"><Check size={17}/>{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15}/></button></div>}
  </div>;
}


function LandingPage({onAuth,authMode,authOpen,onCloseAuth,onSignedIn}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  return <div className="public-landing">
    <header className="landing-nav"><a className="landing-brand" href="/" aria-label="EduEarn home"><strong>EduEarn</strong></a><div className="landing-nav-actions"><button className="public-nav-toggle" type="button" aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(value => !value)}><Menu size={18}/></button><button className="landing-login" type="button" onClick={() => onAuth("login")}>Login</button><button className="landing-signup" type="button" onClick={() => onAuth("signup")}>Sign Up</button></div></header>
    {mobileMenuOpen && <nav className="public-mobile-menu" aria-label="Main navigation"><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/contact">Contact</a><a href="/help">Help</a></nav>}
    <a className="skip-to-content" href="#main-content">Skip to main content</a>
    <main id="main-content" tabIndex="-1">
      <div className="landing-banner"><img src="/eduearn-banner.svg" alt="Axion Co. presents EduEarn — Free Study Notes, Share Knowledge, Earn Together"/></div>
      <p className="about-byline landing-byline"><strong>Axion Co. presents EduEarn-by Madhav Sharma &amp; Team.</strong></p>
      <section className="landing-hero"><div className="landing-hero-copy"><h1>Welcome to EduEarn.<br/><em>One community. Endless possibilities.</em></h1><p>Discover useful study resources, share what you know, and grow together with a community built around learning.</p><div className="landing-hero-actions"><button className="landing-signup large" onClick={() => onAuth("signup")}>Create your free account <ArrowRight size={16}/></button><button className="landing-login large" onClick={() => onAuth("login")}>I already have an account</button></div><span className="landing-trust">One email. One account. Your learning journey starts here.</span></div></section>
      <section className="landing-features"><div className="landing-section-heading"><h2>Everything starts with <em>learning.</em></h2><p>EduEarn brings learners and creators into one welcoming space.</p></div><div className="landing-feature-grid"><article><span className="landing-feature-icon"><BookOpen/></span><h3>Learn freely</h3><p>Explore study notes, courses, videos and useful resources shared by the community.</p></article><article><span className="landing-feature-icon"><UploadCloud/></span><h3>Share knowledge</h3><p>Publish original learning material and help someone understand something new.</p></article><article><span className="landing-feature-icon"><Sparkles/></span><h3>Grow together</h3><p>Build your creator profile, connect with learners and track your progress.</p></article></div></section>
      <section className="landing-bottom-cta"><div><h2>Ready to learn or share?</h2><p>Create one account and get started with EduEarn.</p></div><button className="landing-signup large" onClick={() => onAuth("signup")}>Get started <ArrowRight size={16}/></button></section>
    </main><footer className="landing-footer">
      <span>© 2026 Axion Co. · EduEarn</span>
      <nav className="landing-footer-links" aria-label="Company and legal">
        <a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/contact">Contact</a><a href="/help">Help</a>
      </nav>
      <span>Free Study Notes · Share Knowledge · Earn Together</span>
    </footer>
    {authOpen && <AuthModal initialMode={authMode} key={authMode} onClose={onCloseAuth} onSignedIn={onSignedIn}/>}
  </div>;
}


function PublicInfoPage({activeSection = "", onAuth, authOpen, authMode, onCloseAuth, onSignedIn}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const standalone = typeof onAuth === "function";
  return <div className={standalone ? "public-info-shell" : "about-page"}>
    {standalone && <><header className="public-info-nav"><a href="/" className="landing-brand"><strong>EduEarn</strong></a><div className="public-info-nav-actions"><button className="public-nav-toggle" type="button" aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(value => !value)}><Menu size={18}/></button><button className="landing-login" type="button" onClick={() => onAuth("login")}>Login</button><button className="landing-signup" type="button" onClick={() => onAuth("signup")}>Sign Up</button></div></header>{mobileMenuOpen && <nav className="public-mobile-menu" aria-label="Main navigation"><a href="/">Home</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/contact">Contact</a><a href="/help">Help</a></nav>}</>}
    <a className="skip-to-content" href="#main-content">Skip to main content</a>
    <main className="about-page" id="main-content" tabIndex="-1">
      <div className="about-banner"><img src="/eduearn-banner.svg" alt="Axion Co. presents EduEarn — Free Study Notes, Share Knowledge, Earn Together"/></div>
      <p className="about-byline"><strong>Axion Co. presents EduEarn-by Madhav Sharma &amp; Team.</strong></p>
      {activeSection === "about" && (<section className="about-section" id="about"><h1>About</h1><p>EduEarn is a learning and creator community built to help learners discover useful educational resources and help creators share knowledge. Explore notes, courses, videos and other learning materials, connect with creators, and contribute resources of your own.</p><p>EduEarn is a project by Axion Co. Our goal is to make learning resources easier to discover and knowledge easier to share.</p></section>)}
      {activeSection === "privacy" && (<section className="about-section" id="privacy"><h2>Privacy Policy</h2><p>EduEarn uses account information such as your name, username and email address to provide sign-in, profile and support features. Information and resources you choose to add to your profile or publish may be visible to other users.</p><p>Your signup email is not shown as a public Contact option unless you choose to enable that option in Edit Profile. Do not publish personal or confidential information in resource descriptions, files or profile fields.</p><p>EduEarn uses Supabase services for account, database and file-storage functionality. We use information to operate and protect the service, respond to support requests and review submitted resources. No website can promise absolute security; use a strong, unique password and contact us if you notice an account or privacy concern.</p><p><strong>Advertising:</strong> Third-party advertising is not currently enabled on EduEarn. We do not currently share personal information with advertising providers for ad targeting. If advertising is introduced, we will update this notice before launch, identify the relevant provider and explain applicable data use. EduEarn's planned approach is to avoid behavioural or personalised ad targeting for users under 18 and to apply appropriate age-related protections and any legally required consent before ads are enabled.</p><p>You can contact us to ask a question about your information or request help with your account. This policy may be updated as EduEarn develops; the latest version will be shown on this page.</p></section>)}
      {activeSection === "terms" && (<section className="about-section" id="terms"><h2>Terms &amp; Conditions</h2><p>By using EduEarn, you agree to use the service lawfully and respectfully. You must provide accurate account details, keep your login credentials secure, and use only an account you are authorised to access.</p><p>Only upload or share material that you created or have permission to distribute. Do not post unlawful, harmful, misleading, abusive, infringing or confidential material, attempt to disrupt the service, or misuse another person's account or information.</p><p>You remain responsible for the content you submit. Resources may be reviewed, declined or removed if they do not meet community requirements. Submission does not guarantee publication, reach, payment or earnings. Features and availability may change as the service evolves.</p><p>These terms are a plain-language overview for the current service, not a substitute for legal advice. If you have a question about these terms, contact the EduEarn team before using the relevant feature.</p></section>)}
      {activeSection === "contact" && (<section className="about-section" id="contact"><h2>Contact Us</h2><p>For general questions, account assistance, privacy concerns or collaboration enquiries, reach the team using the details below.</p><div className="about-contact-list"><div><Mail size={17}/><span><strong>Email</strong><a href="mailto:theaxion.co@gmail.com">theaxion.co@gmail.com</a><a href="mailto:themadhavsharma.co@gmail.com">themadhavsharma.co@gmail.com</a></span></div><div><Users size={17}/><span><strong>Phone</strong><a href="tel:+91836010210">8360105210</a></span></div></div></section>)}
      {activeSection === "help" && (<section className="about-section" id="help"><h2>Help</h2><p>Need help signing in, updating your profile, submitting a resource or reporting a problem? Email us with a short description of the issue. Please never send your password or verification codes.</p><a className="about-help-link" href="mailto:theaxion.co@gmail.com?subject=EduEarn%20Help">Contact EduEarn Support <ArrowRight size={16}/></a></section>)}
      <p className="about-updated">© 2026 Axion Co. · EduEarn</p>
    </main>
    {standalone && <footer className="public-info-footer"><a href="/">Home</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/contact">Contact</a><a href="/help">Help</a></footer>}
    {standalone && authOpen && <AuthModal initialMode={authMode} onClose={onCloseAuth} onSignedIn={onSignedIn}/>}
  </div>;
}


function NotFoundPage() {
  return <main className="not-found-page">
    <a className="not-found-brand" href="/" aria-label="EduEarn home">EduEarn</a>
    <section className="not-found-content">
      <span className="not-found-code">ERROR 404</span>
      <div className="not-found-number" aria-hidden="true">404</div>
      <h1>No such page found.</h1>
      <p>The page you’re looking for doesn’t exist or may have moved.</p>
      <a className="not-found-home" href="/">Back to home <ArrowRight size={16}/></a>
    </section>
    <span className="not-found-footer">© 2026 Axion Co. · EduEarn</span>
  </main>;
}

function PageHeading({eyebrow,title,italic,description}) {
  return <section className="page-heading"><div className="eyebrow">{eyebrow}</div><h1>{title}<br/><em>{italic}</em></h1><p>{description}</p></section>;
}
function ResourceSection({items,saved,liked,onSave,onLike,onCreator,onOpen,onDiscover,title,subtitle,empty}) {
  return <section className="resource-section"><div className="section-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{onDiscover && <button className="text-btn" onClick={onDiscover}>View all <ArrowRight size={15}/></button>}</div>{items.length ? <div className="resource-grid">{items.map(item => <article className="resource-card" key={item.id}><div className={"resource-cover "+item.color} style={item.thumbnail_url ? {backgroundImage:"url("+item.thumbnail_url+")",backgroundSize:"cover"} : undefined}><div className="cover-top"><span>{item.type}</span><button onClick={() => onSave(item.id)} aria-label={saved.includes(item.id) ? "Remove saved resource" : "Save resource"} className={saved.includes(item.id) ? "saved icon-btn" : "icon-btn"}><Bookmark size={17} fill={saved.includes(item.id) ? "currentColor" : "none"}/></button></div><div className="cover-symbol">{item.type === "Course" ? <GraduationCap/> : item.type === "Video" ? <PlayCircle/> : <FileText/>}</div><span className="cover-category">{item.category.toUpperCase()}</span></div><div className="resource-info">{item.creatorAccountType !== "learner" && <div className="creator-line"><button type="button" className="creator-profile-link" onClick={() => item.creatorId && onCreator?.(item.creatorId)} disabled={!item.creatorId}><span className="creator-avatar">{item.creator.slice(0,1)}</span>{item.creator}</button><span className="resource-level">{item.level}</span></div>}{item.paidPrice && <span className="paid-resource-price">{new Intl.NumberFormat("en-IN",{style:"currency",currency:item.paidPrice.currency || "INR"}).format(Number(item.paidPrice.price_minor)/100)} · Paid</span>}<button type="button" className="resource-title-button" onClick={() => onOpen?.(item)}><h3>{item.title}</h3></button><p>{item.description}</p><div className="resource-bottom"><button type="button" className="resource-open-button" onClick={() => onOpen?.(item)}><Users size={14}/>{item.type} · View details</button><button onClick={() => onLike(item.id)} className={liked.includes(item.id) ? "liked like-btn" : "like-btn"} aria-label={liked.includes(item.id) ? "Unlike resource" : "Like resource"}><Heart size={15} fill={liked.includes(item.id) ? "currentColor" : "none"}/>{item.likes + (liked.includes(item.id) ? 0 : 0)}</button></div></div></article>)}</div> : <div className="empty-state"><Search size={24}/><strong>{empty || "No resources found."}</strong><span>Try changing your search or filters.</span></div>}</section>;
}

export default App;
