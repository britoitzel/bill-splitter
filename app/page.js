"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { useUser } from "../lib/useUser";

const TIP_PRESETS = [0, 15, 18, 20, 25];

let nextId = 3;

function money(n) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function num(v) {
  const n = parseFloat(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Split cents so the shares always add up exactly to the total.
function splitCents(totalCents, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum === 0) return weights.map(() => 0);
  const raw = weights.map((w) => (totalCents * w) / sum);
  const base = raw.map(Math.floor);
  let left = totalCents - base.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) base[order[k].i]++;
  return base;
}

export default function Home() {
  const { user } = useUser();
  const [saveState, setSaveState] = useState({ status: "idle", message: "" });

  const [mode, setMode] = useState("even");
  const [subtotal, setSubtotal] = useState("");
  const [tax, setTax] = useState("");
  const [tipPct, setTipPct] = useState("18");
  const [people, setPeople] = useState([
    { id: 1, name: "Person 1", amount: "" },
    { id: 2, name: "Person 2", amount: "" },
  ]);

  const updatePerson = (id, field, value) =>
    setPeople((ps) => ps.map((p) => (p.id === id ? { ...p, [field]: value } : p)));

  const addPerson = () => {
    const id = nextId++;
    setPeople((ps) => [...ps, { id, name: `Person ${id}`, amount: "" }]);
  };

  const removePerson = (id) => setPeople((ps) => ps.filter((p) => p.id !== id));

  const reset = () => {
    setSubtotal("");
    setTax("");
    setTipPct("18");
    nextId = 3;
    setPeople([
      { id: 1, name: "Person 1", amount: "" },
      { id: 2, name: "Person 2", amount: "" },
    ]);
  };

  // In itemized mode the subtotal is the sum of what each person ordered.
  const itemizedSum = people.reduce((s, p) => s + num(p.amount), 0);
  const sub = mode === "even" ? num(subtotal) : itemizedSum;
  const taxAmt = num(tax);
  const tipAmt = Math.round(sub * num(tipPct)) / 100; // rounded to the cent
  const total = sub + taxAmt + tipAmt;

  const weights = mode === "even" ? people.map(() => 1) : people.map((p) => num(p.amount));
  const subShares = splitCents(Math.round(sub * 100), weights);
  const taxShares = splitCents(Math.round(taxAmt * 100), weights);
  const tipShares = splitCents(Math.round(tipAmt * 100), weights);

  const rows = people.map((p, i) => ({
    ...p,
    sub: subShares[i] / 100,
    tax: taxShares[i] / 100,
    tip: tipShares[i] / 100,
    owes: (subShares[i] + taxShares[i] + tipShares[i]) / 100,
  }));

  // Clear the "Saved" message once the bill changes.
  useEffect(() => {
    setSaveState((s) => (s.status === "saved" || s.status === "error" ? { status: "idle", message: "" } : s));
  }, [mode, subtotal, tax, tipPct, people]);

  const saveSplit = async () => {
    if (!isSupabaseConfigured || !user || total === 0) return;
    setSaveState({ status: "saving", message: "" });
    const { error } = await supabase.from("splits").insert({
      mode,
      subtotal: sub,
      tax: taxAmt,
      tip_pct: num(tipPct),
      tip: tipAmt,
      total,
      people: rows.map(({ name, sub, tax, tip, owes }) => ({
        name: name || "Unnamed",
        sub,
        tax,
        tip,
        owes,
      })),
    });
    setSaveState(
      error
        ? { status: "error", message: `Couldn't save: ${error.message}` }
        : { status: "saved", message: "Saved." }
    );
  };

  return (
    <main>
      <h1>Bill Splitter</h1>
      <p className="sub">Enter the bill, pick a tip, and see what everyone owes.</p>

      <section className="card">
        <h2>How to split</h2>
        <div className="toggle">
          <button className={mode === "even" ? "active" : ""} onClick={() => setMode("even")}>
            Split evenly
          </button>
          <button className={mode === "itemized" ? "active" : ""} onClick={() => setMode("itemized")}>
            By what each person ordered
          </button>
        </div>

        <div className="grid">
          {mode === "even" && (
            <div>
              <label htmlFor="subtotal">Bill subtotal ($)</label>
              <input
                id="subtotal"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="0.00"
                value={subtotal}
                onChange={(e) => setSubtotal(e.target.value)}
              />
            </div>
          )}
          <div>
            <label htmlFor="tax">Tax ($)</label>
            <input
              id="tax"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              value={tax}
              onChange={(e) => setTax(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="tip">Tip (%)</label>
            <input
              id="tip"
              type="number"
              min="0"
              step="1"
              inputMode="decimal"
              value={tipPct}
              onChange={(e) => setTipPct(e.target.value)}
            />
          </div>
        </div>
        <div className="tips">
          {TIP_PRESETS.map((t) => (
            <button
              key={t}
              className={String(t) === String(tipPct) ? "active" : ""}
              onClick={() => setTipPct(String(t))}
            >
              {t}%
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>People ({people.length})</h2>
        {people.map((p) => (
          <div key={p.id} className={`person ${mode === "even" ? "even" : ""}`}>
            <input
              aria-label="Name"
              value={p.name}
              onChange={(e) => updatePerson(p.id, "name", e.target.value)}
            />
            {mode === "itemized" && (
              <input
                aria-label={`${p.name}'s items ($)`}
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="Items $"
                value={p.amount}
                onChange={(e) => updatePerson(p.id, "amount", e.target.value)}
              />
            )}
            <button
              className="link"
              onClick={() => removePerson(p.id)}
              disabled={people.length <= 1}
              aria-label={`Remove ${p.name}`}
            >
              Remove
            </button>
          </div>
        ))}
        <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
          <button className="primary" onClick={addPerson}>+ Add person</button>
          <button onClick={reset}>Reset</button>
        </div>
      </section>

      <section className="card results">
        <h2>Results</h2>
        <div className="summary">
          <div><span>Subtotal</span><strong>{money(sub)}</strong></div>
          <div><span>Tax</span><strong>{money(taxAmt)}</strong></div>
          <div><span>Tip</span><strong>{money(tipAmt)}</strong></div>
          <div><span>Total</span><strong>{money(total)}</strong></div>
        </div>

        {total === 0 ? (
          <p className="sub" style={{ margin: 0 }}>
            {mode === "even"
              ? "Enter a bill subtotal to see each person's share."
              : "Enter what each person ordered to see their share."}
          </p>
        ) : (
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
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.name || "Unnamed"}</td>
                  <td>{money(r.sub)}</td>
                  <td>{money(r.tax)}</td>
                  <td>{money(r.tip)}</td>
                  <td className="owe">{money(r.owes)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td>{money(sub)}</td>
                <td>{money(taxAmt)}</td>
                <td>{money(tipAmt)}</td>
                <td>{money(rows.reduce((s, r) => s + r.owes, 0))}</td>
              </tr>
            </tfoot>
          </table>
        )}
        {mode === "itemized" && sub === 0 && taxAmt > 0 && (
          <p className="warn">Tax is split by what each person ordered, so add their item amounts.</p>
        )}

        <div className="save-row">
          {user ? (
            <button
              className="primary"
              onClick={saveSplit}
              disabled={total === 0 || saveState.status === "saving"}
            >
              {saveState.status === "saving" ? "Saving…" : "Save to history"}
            </button>
          ) : (
            <p className="hint" style={{ margin: 0 }}>
              <Link href="/login">Log in</Link> to save this split to your history.
            </p>
          )}
          {saveState.status === "saved" && (
            <span className="ok">
              {saveState.message} <Link href="/history">View history</Link>
            </span>
          )}
          {saveState.status === "error" && <span className="warn">{saveState.message}</span>}
        </div>
      </section>
    </main>
  );
}
