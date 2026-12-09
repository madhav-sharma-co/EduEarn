import { useState } from "react";
import { X, Mail, Lock, UserRound, ArrowRight } from "lucide-react";
import { isSupabaseConfigured, supabase } from "../lib/supabase.js";

export default function AuthModal({ onClose, onSignedIn, initialMode = "signup" }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmationPending, setConfirmationPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!isSupabaseConfigured) {
      setMessage("Supabase is not configured yet. Add the project URL and publishable key to .env.local.");
      return;
    }
    setBusy(true);
    setMessage("");
    const normalizedEmail = email.trim().toLowerCase();
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { emailRedirectTo: window.location.origin, data: { display_name: displayName.trim(), username: username.trim() || null } }
        });
        if (error) throw error;
        if (data.session) {
          onSignedIn?.(data.session);
          onClose();
        } else {
          setConfirmationPending(true);
          setMessage("Account request received. Check your email for the confirmation link, then sign in.");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
        if (error) throw error;
        onSignedIn?.(data.session);
        onClose();
      }
    } catch (error) {
      const raw = (error.message || "").toLowerCase();
      setMessage(raw.includes("already registered") || raw.includes("already exists") || raw.includes("user already") ? "An account already exists for this email. Please log in instead." : error.message || "Could not complete authentication. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    if (!isSupabaseConfigured || !email.trim()) return;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim().toLowerCase(),
        options: { emailRedirectTo: window.location.origin }
      });
      if (error) throw error;
      setMessage("A new confirmation email has been sent. Open the newest email and use its confirmation link.");
    } catch (error) {
      setMessage(error.message || "Could not resend the confirmation email.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="modal-backdrop" onClick={onClose}>
    <form className="publish-modal auth-modal" onSubmit={submit} onClick={event => event.stopPropagation()}>
      <div className="modal-head"><div><span className="eyebrow">YOUR EDU EARN ACCOUNT</span><h2>{mode === "signup" ? "Join the community" : "Welcome back"}</h2></div><button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X/></button></div>
      <p className="auth-intro">One account to learn, create and grow.</p>
      {mode === "signup" && <>
        <label>Your name<div className="auth-input"><UserRound size={16}/><input required value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Display name"/></div></label>
        <label>Username (optional)<input minLength="3" maxLength="24" pattern="[A-Za-z0-9_]{3,24}" value={username} onChange={e => setUsername(e.target.value)} placeholder="your_username"/></label>
      </>}
      <label>Email<div className="auth-input"><Mail size={16}/><input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></div></label>
      <label>Password<div className="auth-input"><Lock size={16}/><input required minLength="8" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters"/></div></label>
      {message && <p className="auth-message" role="status">{message}</p>}
      {(confirmationPending || mode === "login") && <button className="secondary-btn full-btn" type="button" onClick={resendConfirmation} disabled={busy || !email.trim()}>Resend confirmation email</button>}
      <button className="primary-btn full-btn" type="submit" disabled={busy}>{busy ? "Please wait..." : mode === "signup" ? "Create account" : "Sign in"} <ArrowRight size={16}/></button>
      <p className="auth-switch">{mode === "signup" ? "Already have an account?" : "New to EduEarn?"} <button type="button" onClick={() => {setMode(mode === "signup" ? "login" : "signup");setMessage("");}}>{mode === "signup" ? "Sign in" : "Create account"}</button></p>
      <p className="modal-disclaimer">Use an email address you control. Never share your password with anyone.</p>
    </form>
  </div>;
}
