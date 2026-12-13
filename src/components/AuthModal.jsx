import { useState } from "react";
import { X, Lock, UserRound, AtSign, Mail, ArrowRight } from "lucide-react";
import { isSupabaseConfigured, supabase } from "../lib/supabase.js";

const USERNAME_PATTERN = /^[a-z0-9_]{3,24}$/;
const RESERVED_ADMIN_USERNAME = "axion.co";
const EMAIL_CONFIRM_REDIRECT = "https://eduearn-app.vercel.app/?auth=confirm";
const PASSWORD_RESET_REDIRECT = "https://eduearn-app.vercel.app/?auth=recovery";

export default function AuthModal({ onClose, onSignedIn, initialMode = "signup" }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmationPending, setConfirmationPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!isSupabaseConfigured) {
      setMessage("EduEarn authentication is not configured. Please try again later.");
      return;
    }

    const normalizedUsername = username.trim().replace(/^@/, "").toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (mode === "signup") {
      if (!displayName.trim() || displayName.trim().length > 60) {
        setMessage("Enter your name (up to 60 characters).");
        return;
      }
      if (!USERNAME_PATTERN.test(normalizedUsername)) {
        setMessage("Username must be 3–24 characters using lowercase letters, numbers or underscores.");
        return;
      }
      if (password.length < 8) {
        setMessage("Your password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setMessage("Your passwords do not match.");
        return;
      }
    } else if (mode === "login" && !USERNAME_PATTERN.test(normalizedUsername) && normalizedUsername !== RESERVED_ADMIN_USERNAME) {
      setMessage("Enter your username.");
      return;
    } else if (mode === "forgot" && !normalizedEmail) {
      setMessage("Enter the email address linked to your account.");
      return;
    } else if (mode === "recovery") {
      if (password.length < 8) {
        setMessage("Your password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setMessage("Your passwords do not match.");
        return;
      }
    }

    setBusy(true);
    setMessage("");
    try {
      if (mode === "signup") {
        const { data: existing, error: lookupError } = await supabase
          .from("profiles")
          .select("id")
          .eq("username", normalizedUsername)
          .maybeSingle();
        if (lookupError) throw lookupError;
        if (existing) {
          setMessage("That username is already taken. Please choose another.");
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: EMAIL_CONFIRM_REDIRECT,
            data: { display_name: displayName.trim(), username: normalizedUsername }
          }
        });
        if (error) throw error;
        if (data.session) {
          onSignedIn?.(data.session);
          onClose();
        } else {
          setConfirmationPending(true);
          setMessage("Account created! Check your inbox for the EduEarn verification email. Open its Verify button to activate your account.");
        }
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: PASSWORD_RESET_REDIRECT
        });
        if (error) throw error;
        setMessage("If an account exists for this email, a password reset link has been sent.");
      } else if (mode === "recovery") {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setMessage("Your password has been updated. You can now continue using EduEarn.");
      } else {
        const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/login-with-username`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
          },
          body: JSON.stringify({ username: normalizedUsername, password })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.access_token || !result.refresh_token) {
          throw new Error("Incorrect username or password, or your email is not confirmed yet.");
        }
        const { data, error } = await supabase.auth.setSession({
          access_token: result.access_token,
          refresh_token: result.refresh_token
        });
        if (error) throw error;
        onSignedIn?.(data.session);
        onClose();
      }
    } catch (error) {
      const raw = (error.message || "").toLowerCase();
      setMessage(
        raw.includes("already registered") || raw.includes("already exists") || raw.includes("user already")
          ? "An account already exists for this email. Please log in instead."
          : raw.includes("profiles_username") || raw.includes("duplicate key")
            ? "That username is already taken. Please choose another."
            : error.message || "Could not complete authentication. Please try again."
      );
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
        options: { emailRedirectTo: EMAIL_CONFIRM_REDIRECT }
      });
      if (error) throw error;
      setMessage("A new confirmation email has been sent. Use the newest confirmation link.");
    } catch (error) {
      setMessage(error.message || "Could not resend the confirmation email.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="modal-backdrop" onClick={onClose}>
    <form className="publish-modal auth-modal" onSubmit={submit} onClick={event => event.stopPropagation()}>
      <div className="modal-head">
        <div><span className="eyebrow">YOUR EDU EARN ACCOUNT</span><h2>{mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : mode === "recovery" ? "Choose a new password" : "Welcome back"}</h2></div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
      </div>
      <p className="auth-intro">One account to learn, create and grow.</p>
      {mode === "signup" && <>
        <label>Your name<div className="auth-input"><UserRound size={16}/><input required maxLength="60" autoComplete="name" value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Enter your name"/></div></label>
        <label>Username<div className="auth-input"><AtSign size={16}/><input required minLength="3" maxLength="24" pattern="[A-Za-z0-9_]{3,24}" autoCapitalize="none" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} placeholder="your_username"/></div><span className="auth-field-hint">3–24 characters. Letters, numbers and underscores only. Must be unique.</span></label>
        <label>Email<div className="auth-input"><Mail size={16}/><input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></div></label>
        <label>Password<div className="auth-input"><Lock size={16}/><input required minLength="8" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters"/></div></label>
        <label>Confirm password<div className="auth-input"><Lock size={16}/><input required minLength="8" type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Enter your password again"/></div></label>
      </>}
      {mode === "login" && <>
        <label>Username<div className="auth-input"><AtSign size={16}/><input required minLength="3" maxLength="24" autoCapitalize="none" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} placeholder="your_username or Axion.co"/></div></label>
        <label>Password<div className="auth-input"><Lock size={16}/><input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Your password"/></div></label>
      </>}
      {mode === "forgot" && <label>Email<div className="auth-input"><Mail size={16}/><input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></div></label>}
      {mode === "recovery" && <>
        <label>New password<div className="auth-input"><Lock size={16}/><input required minLength="8" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters"/></div></label>
        <label>Confirm new password<div className="auth-input"><Lock size={16}/><input required minLength="8" type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Enter your password again"/></div></label>
      </>}
      {message && <p className="auth-message" role="status">{message}</p>}
      {confirmationPending && <button className="secondary-btn full-btn" type="button" onClick={resendConfirmation} disabled={busy || !email.trim()}>Resend confirmation email</button>}
      {mode === "login" && <button className="text-btn" type="button" onClick={() => { setMode("forgot"); setMessage(""); }}>Forgot password?</button>}
      <button className="primary-btn full-btn" type="submit" disabled={busy}>{busy ? "Please wait..." : mode === "signup" ? "Create account" : mode === "login" ? "Log in" : mode === "forgot" ? "Send reset link" : "Update password"} <ArrowRight size={16}/></button>
      {(mode === "forgot" || mode === "recovery") && <p className="auth-switch"><button type="button" onClick={() => { setMode("login"); setMessage(""); setPassword(""); setConfirmPassword(""); }}>Back to login</button></p>}
      {(mode === "signup" || mode === "login") && <p className="auth-switch">{mode === "signup" ? "Already have an account?" : "New to EduEarn?"} <button type="button" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setMessage(""); setConfirmationPending(false); }}>{mode === "signup" ? "Log in" : "Sign up"}</button></p>}
      <p className="modal-disclaimer">Keep your password private. EduEarn will never ask you to share it.</p>
    </form>
  </div>;
}
