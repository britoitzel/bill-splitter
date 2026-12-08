"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { useUser } from "../../lib/useUser";

export default function NavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useUser();
  const [theme, setTheme] = useState("light");

  // Pick up the theme the head script already applied.
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };

  const signOut = async () => {
    await supabase?.auth.signOut();
    router.push("/login");
  };

  const linkClass = (href) => (pathname === href ? "nav-link active" : "nav-link");

  return (
    <nav className="nav">
      <div className="nav-links">
        <Link href="/" className={linkClass("/")}>Splitter</Link>
        <Link href="/history" className={linkClass("/history")}>History</Link>
      </div>
      <div className="nav-right">
        {!loading && user && (
          <>
            <span className="nav-email" title={user.email}>{user.email}</span>
            <button onClick={signOut}>Log out</button>
          </>
        )}
        {!loading && !user && pathname !== "/login" && (
          <Link href="/login" className="button-link">Log in</Link>
        )}
        <button onClick={toggleTheme} aria-label="Toggle dark mode">
          {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
        </button>
      </div>
    </nav>
  );
}
