import { useEffect, useState } from "react";
import { X, Lock, UserRound, AtSign, Mail, ArrowRight, BookOpen } from "lucide-react";
import { isSupabaseConfigured, supabase } from "../lib/supabase.js";

const USERNAME_PATTERN = /^[a-z0-9_]{3,24}$/;
const RESERVED_ADMIN_USERNAME = "axion.co";
const TERMS_VERSION = "2026-12-13";
const PRIVACY_VERSION = "2026-12-13";
const EMAIL_CONFIRM_REDIRECT = "https://eduearn-app.vercel.app/?auth=confirm";
const PASSWORD_RESET_REDIRECT = "https://eduearn-app.vercel.app/?auth=recovery";

export default function AuthModal({ onClose, onSignedIn, initialMode = "signup", pageMode = false }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [accountType, setAccountType] = useState("learner");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmationPending, setConfirmationPending] = useState(false);

  useEffect(() => { setMode(initialMode); }, [initialMode]);

  const isAdminIdentifier = identifier.trim().replace(/^@/, "").toLowerCase() === RESERVED_ADMIN_USERNAME;

  async function submit(event) {
    event.preventDefault();
    if (!isSupabaseConfigured) {
      setMessage("EduEarn authentication is not configured. Please try again later.");
      return;
    }

    const normalizedUsername = username.trim().replace(/^@/, "").toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedIdentifier = identifier.trim().replace(/^@/, "").toLowerCase();

    if (mode === "signup") {
      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        setMessage("Enter a valid email address.");
        return;
      }
    } else if (mode === "complete-signup") {
      if (!displayName.trim() || displayName.trim().length > 60) {
        setMessage("Enter your name (up to 60 characters).");
        return;
      }
      if (!USERNAME_PATTERN.test(normalizedUsername)) {
        setMessage("Username must be 3–24 characters using lowercase letters, numbers or underscores.");
        return;
      }
      if (!termsAccepted) {
        setMessage("Please read and accept the Terms and Privacy Policy to create your account.");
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
    } else if (mode === "login") {
      const validUsername = USERNAME_PATTERN.test(normalizedIdentifier) || normalizedIdentifier === RESERVED_ADMIN_USERNAME;
      const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedIdentifier);
      if (!validUsername && !validEmail) {
        setMessage("Enter a valid @username or email address.");
        return;
      }
      if (!password) {
        setMessage("Enter your password.");
        return;
      }
    } else if (mode === "forgot") {
      if (!normalizedIdentifier) {
        setMessage("Enter your username or email address.");
        return;
      }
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
        const randomBytes = crypto.getRandomValues(new Uint8Array(48));
        const temporaryPassword = Array.from(randomBytes, byte => byte.toString(16).padStart(2, "0")).join("");
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password: temporaryPassword,
          options: { emailRedirectTo: EMAIL_CONFIRM_REDIRECT }
        });
        if (error) throw error;
        if (data.session) {
          await supabase.auth.signOut({ scope: "local" });
          throw new Error("Email confirmation is required before you can complete registration. Please check your inbox.");
        }
        setConfirmationPending(true);
        setMessage("Your signup link is on its way. Open it on this device to finish creating your EduEarn account.");
      } else if (mode === "complete-signup") {
        const { data: current, error: currentError } = await supabase.auth.getUser();
        if (currentError) throw currentError;
        if (!current?.user?.email_confirmed_at) {
          throw new Error("Open a valid signup link from your email before completing registration.");
        }
        const { data: existing, error: lookupError } = await supabase
          .from("profiles")
          .select("id")
          .ilike("username", normalizedUsername)
          .maybeSingle();
        if (lookupError) throw lookupError;
        if (existing && existing.id !== current.user.id) {
          setMessage("That username is already taken. Please choose another.");
          return;
        }
        const { error } = await supabase.auth.updateUser({
          password,
          data: {
            display_name: displayName.trim(),
            username: normalizedUsername,
            account_type: accountType,
            terms_accepted: true,
            terms_version: TERMS_VERSION,
            privacy_version: PRIVACY_VERSION
          }
        });
        if (error) throw error;
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !sessionData.session) throw sessionError || new Error("Your account was created, but we couldn't load your session. Please log in.");
        window.history.replaceState({}, "", "/");
        onSignedIn?.(sessionData.session);
        onClose?.();
      } else if (mode === "forgot") {
        const { error } = await supabase.functions.invoke("request-password-reset", {
          body: { identifier: normalizedIdentifier }
        });
        if (error) throw error;
        setMessage("If an eligible EduEarn account matches that information, a password reset email has been sent.");
      } else if (mode === "recovery") {
        const { data: currentUserData, error: currentUserError } = await supabase.auth.getUser();
        if (currentUserError) throw currentUserError;
        if (currentUserData?.user?.id === "ea8e77b4-c56f-4432-9c7b-8351e0ddf8d4") {
          throw new Error("The official administrator password is managed through authorised backend operations only.");
        }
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
          body: JSON.stringify({ identifier: normalizedIdentifier, password })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.access_token || !result.refresh_token) {
          throw new Error("Incorrect username/email or password, or your email is not confirmed yet.");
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

  return <div className={pageMode ? "auth-flow-page" : "modal-backdrop"} onClick={pageMode ? undefined : onClose}>
    <form className="publish-modal auth-modal" onSubmit={submit} onClick={event => event.stopPropagation()}>
      <div className="modal-head">
        <div><span className="eyebrow">YOUR EDU EARN ACCOUNT</span><h2>{mode === "signup" ? "Sign up with email" : mode === "complete-signup" ? "Complete your account" : mode === "forgot" ? "Reset your password" : mode === "recovery" ? "Choose a new password" : "Welcome back"}</h2></div>
        {!pageMode && <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>}
      </div>
      <p className="auth-intro">One account to learn, create and grow.</p>
      {mode === "signup" && <>
        <label>Email<div className="auth-input"><Mail size={16}/><input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></div></label>
        <p className="auth-field-hint">We'll email you a secure signup link. You will choose your name, username, account type and password after opening it.</p>
      </>}
      {mode === "complete-signup" && <>
        <p className="auth-field-hint">Your email is verified. Complete these details to create your EduEarn profile.</p>
        <label>Your name<div className="auth-input"><UserRound size={16}/><input required maxLength="60" autoComplete="name" value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Enter your name"/></div></label>
        <label>Choose your account type</label>
        <div className="account-type-toggle auth-account-type" role="group" aria-label="Choose account type">
          <button type="button" className={accountType === "learner" ? "active" : ""} aria-pressed={accountType === "learner"} onClick={() => setAccountType("learner")}><UserRound size={15}/> Learner</button>
          <button type="button" className={accountType === "creator" ? "active" : ""} aria-pressed={accountType === "creator"} onClick={() => setAccountType("creator")}><BookOpen size={15}/> Creator</button>
        </div>
        <label>Username<div className="auth-input"><AtSign size={16}/><input required minLength="3" maxLength="24" pattern="[A-Za-z0-9_]{3,24}" autoCapitalize="none" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} placeholder="your_username"/></div><span className="auth-field-hint">3–24 characters. Letters, numbers and underscores only. Must be unique.</span></label>
        <label>Password<div className="auth-input"><Lock size={16}/><input required minLength="8" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters"/></div></label>
        <label>Confirm password<div className="auth-input"><Lock size={16}/><input required minLength="8" type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Enter your password again"/></div></label>
        <label className="settings-confirm-check auth-terms-check"><input type="checkbox" checked={termsAccepted} onChange={e => setTermsAccepted(e.target.checked)} required/><span>I agree to the <a href="/terms" target="_blank" rel="noreferrer">Terms of Service</a> and <a href="/privacy" target="_blank" rel="noreferrer">Privacy Policy</a>.</span></label>
      </>}
      {mode === "login" && <>
        <label>Username or email<div className="auth-input"><AtSign size={16}/><input required autoCapitalize="none" autoComplete="username" value={identifier} onChange={e => setIdentifier(e.target.value)} placeholder="@username or you@example.com"/></div></label>
        <label>Password<div className="auth-input"><Lock size={16}/><input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password"/></div></label>
      </>}
      {mode === "forgot" && <label>Username or email<div className="auth-input"><AtSign size={16}/><input required autoCapitalize="none" autoComplete="username" value={identifier} onChange={e => setIdentifier(e.target.value)} placeholder="@username or you@example.com"/></div></label>}
      {mode === "recovery" && <>
        <label>New password<div className="auth-input"><Lock size={16}/><input required minLength="8" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters"/></div></label>
        <label>Confirm new password<div className="auth-input"><Lock size={16}/><input required minLength="8" type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Enter your password again"/></div></label>
      </>}
      {message && <p className="auth-message" role="status">{message}</p>}
      {confirmationPending && <button className="secondary-btn full-btn" type="button" onClick={resendConfirmation} disabled={busy || !email.trim()}>Resend confirmation email</button>}
      {mode === "login" && !isAdminIdentifier && <button className="text-btn" type="button" onClick={() => { setMode("forgot"); setMessage(""); setIdentifier(""); setPassword(""); }}>Forgot password?</button>}
      {mode === "complete-signup" && !termsAccepted && <p className="auth-field-hint auth-submit-hint">Accept the Terms of Service and Privacy Policy to create your account.</p>}
      <button className="primary-btn full-btn" type="submit" disabled={busy || (mode === "complete-signup" && !termsAccepted)}>{busy ? "Please wait..." : mode === "signup" ? "Send signup link" : mode === "complete-signup" ? "Create account" : mode === "login" ? "Log in" : mode === "forgot" ? "Send reset link" : "Update password"} <ArrowRight size={16}/></button>
      {(mode === "forgot" || mode === "recovery") && <p className="auth-switch"><button type="button" onClick={() => { setMode("login"); setMessage(""); setPassword(""); setConfirmPassword(""); }}>Back to login</button></p>}
      {(mode === "signup" || mode === "login") && <p className="auth-switch">{mode === "signup" ? "Already have an account?" : "New to EduEarn?"} <button type="button" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setMessage(""); setConfirmationPending(false); setIdentifier(""); }}>{mode === "signup" ? "Log in" : "Sign up"}</button></p>}
      {(mode === "login" || mode === "signup") && <p className="modal-disclaimer">Keep your password private. EduEarn will never ask you to share it.</p>}
    </form>
  </div>;
}

