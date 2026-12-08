"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured, supabase } from "../../lib/supabase";
import { useUser } from "../../lib/useUser";
import SetupNotice from "../components/SetupNotice";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useUser();
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Already signed in → go to the splitter.
  useEffect(() => {
    if (!loading && user) router.replace("/");
  }, [loading, user, router]);

  if (!isSupabaseConfigured) {
    return (
      <main>
        <h1>Log in</h1>
        <SetupNotice />
      </main>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);

    const creds = { email: email.trim(), password };
    const { data, error } =
      mode === "login"
        ? await supabase.auth.signInWithPassword(creds)
        : await supabase.auth.signUp(creds);

    setBusy(false);

    if (error) {
      setError(error.message);
      return;
    }
    if (data.session) {
      router.replace("/");
    } else {
      // Only happens if "Confirm email" is still on in Supabase.
      setMessage(
        "Account created, but Supabase is asking for email confirmation. Turn off “Confirm email” in Supabase (Authentication › Sign In / Providers › Email), then log in."
      );
    }
  };

  const switchMode = (next) => {
    setMode(next);
    setError("");
    setMessage("");
  };

  return (
    <main className="narrow">
      <h1>{mode === "login" ? "Log in" : "Create an account"}</h1>
      <p className="sub">Log in to save your splits and see them in your history.</p>

      <section className="card">
        <div className="toggle">
          <button className={mode === "login" ? "active" : ""} onClick={() => switchMode("login")}>
            Log in
          </button>
          <button className={mode === "signup" ? "active" : ""} onClick={() => switchMode("signup")}>
            Sign up
          </button>
        </div>

        <form onSubmit={submit} className="stack">
          <div>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {mode === "signup" && <p className="hint">At least 6 characters.</p>}
          </div>

          {error && <p className="warn">{error}</p>}
          {message && <p className="hint">{message}</p>}

          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>
      </section>
    </main>
  );
}
