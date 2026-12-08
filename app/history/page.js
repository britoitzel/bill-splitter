"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "../../lib/supabase";
import { useUser } from "../../lib/useUser";
import SetupNotice from "../components/SetupNotice";

function money(n) {
  return Number(n).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function when(iso) {
  return new Date(iso).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function HistoryPage() {
  const { user, loading } = useUser();
  const [splits, setSplits] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    supabase
      .from("splits")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setError(error.message);
          setStatus("error");
        } else {
          setSplits(data);
          setStatus("ready");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const remove = async (id) => {
    if (!window.confirm("Delete this split from your history?")) return;
    const { error } = await supabase.from("splits").delete().eq("id", id);
    if (error) {
      setError(error.message);
      return;
    }
    setSplits((s) => s.filter((x) => x.id !== id));
  };

  if (!isSupabaseConfigured) {
    return (
      <main>
        <h1>History</h1>
        <SetupNotice />
      </main>
    );
  }

  if (loading) {
    return (
      <main>
        <h1>History</h1>
        <p className="sub">Loading…</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main>
        <h1>History</h1>
        <section className="card">
          <p style={{ margin: 0 }}>
            <Link href="/login">Log in</Link> to see the splits you&apos;ve saved.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main>
      <h1>History</h1>
      <p className="sub">Splits you&apos;ve saved, newest first.</p>

      {status === "loading" && <p className="sub">Loading…</p>}
      {error && <p className="warn">Couldn&apos;t load your history: {error}</p>}

      {status === "ready" && splits.length === 0 && (
        <section className="card">
          <p style={{ margin: 0 }}>
            No saved splits yet. <Link href="/">Split a bill</Link> and press “Save to history”.
          </p>
        </section>
      )}

      {splits.map((s) => (
        <section key={s.id} className="card results">
          <div className="history-head">
            <div>
              <h2 style={{ margin: 0 }}>{money(s.total)}</h2>
              <p className="hint" style={{ margin: 0 }}>
                {when(s.created_at)} · {s.mode === "even" ? "Split evenly" : "By what each person ordered"} ·{" "}
                {s.people.length} {s.people.length === 1 ? "person" : "people"} · {Number(s.tip_pct)}% tip
              </p>
            </div>
            <button className="link" onClick={() => remove(s.id)}>Delete</button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Food</th>
                <th>Tax</th>
                <th>Tip</th>
                <th>Owes</th>
              </tr>
            </thead>
            <tbody>
              {s.people.map((p, i) => (
                <tr key={i}>
                  <td>{p.name}</td>
                  <td>{money(p.sub)}</td>
                  <td>{money(p.tax)}</td>
                  <td>{money(p.tip)}</td>
                  <td className="owe">{money(p.owes)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td>{money(s.subtotal)}</td>
                <td>{money(s.tax)}</td>
                <td>{money(s.tip)}</td>
                <td>{money(s.total)}</td>
              </tr>
            </tfoot>
          </table>
        </section>
      ))}
    </main>
  );
}
