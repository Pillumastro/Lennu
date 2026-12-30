import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import Logo from "./Logo";
import { PLAN_NAMES, usePlan } from "./plan";
import "./pricing.css";

// Entries in [brackets] are still being built
const PLANS = [
  { id: "free", price: "€0", line: "Jump right in", features: [
    "Unlimited online play", "All 13 Stockfish levels", "3 game reviews a day", "Daily puzzle", "Game history"] },
  { id: "plus", price: "€2.99", line: "Sharpen your game", button: "Level up", features: [
    "Unlimited game reviews", "Opening explanations", "No ads", "GIF profile, badge colours and emoji", ["Advanced stats"]] },
  { id: "premium", price: "€4.99", line: "Play like you mean it", button: "Go Premium", ribbon: "The full package", features: [
    "Everything in Plus", "Animated picture ring", ["Deep Stockfish analysis"], ["Every move explained"],
    ["Stats that show weak spots"], ["Guided training lessons"]] }
];

// Where each piece of the celebration burst flies to
const BURST = Array.from({ length: 28 }, (_, i) => {
  const a = i / 28 * Math.PI * 2, r = 170 + (i % 4) * 45;
  return { "--x": `${Math.round(Math.cos(a) * r)}px`, "--y": `${Math.round(Math.sin(a) * r)}px`, "--s": `${9 + (i % 3) * 6}px`, "--k": i % 5 };
});

// Rows of the comparison table: feature, Free, Plus, Premium, still being built
const COMPARE = [
  ["Play", [
    ["Online play", "Unlimited", "Unlimited", "Unlimited"],
    ["Stockfish levels", "All", "All", "All"],
    ["Daily puzzle", true, true, true],
    ["Game history", true, true, true]] ],
  ["Improve", [
    ["Game reviews", "3 a day", "Unlimited", "Unlimited"],
    ["Opening explanations", false, true, true],
    ["Advanced stats", false, true, true, true],
    ["Deep Stockfish analysis", false, false, true, true],
    ["Every move explained", false, false, true, true],
    ["Stats that show weak spots", false, false, true, true],
    ["Guided training lessons", false, false, true, true]] ],
  ["Style and comfort", [
    ["No ads", false, true, true],
    ["GIF profile, badge colours and emoji", false, true, true],
    ["Animated picture ring", false, false, true]] ]
];

const cell = v => v === true ? <span className="pr-yes" role="img" aria-label="Included">✓</span>
  : v === false ? <span className="pr-no" role="img" aria-label="Not included">–</span> : v;

const SPARKS = [[34, 14, 24], [78, 24, 16], [76, 58, 28], [22, 56, 13]];

export default function Pricing({ loggedIn, onBack }) {
  const plan = usePlan();
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  // The browser's Back button from Stripe can restore this page with the button still busy
  useEffect(() => {
    const reset = () => setBusy("");
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  // Asks the checkout function for a Stripe payment page and goes there
  async function upgrade(id) {
    setBusy(id);
    setMessage("");
    const { data, error } = await supabase.functions.invoke("swift-processor", { body: { plan: id } });
    if (data?.url) return window.location.assign(data.url);
    const details = await error?.context?.json?.().catch(() => null);
    setMessage(details?.error || details?.message || error?.message || "Could not open checkout.");
    setBusy("");
  }
  // Stripe's own page for cancelling or switching plans
  async function manage(id) {
    setBusy(id);
    setMessage("");
    const { data, error } = await supabase.functions.invoke("billing");
    if (data?.url) return window.location.assign(data.url);
    const details = await error?.context?.json?.().catch(() => null);
    setMessage(details?.error || details?.message || error?.message || "Could not open billing.");
    setBusy("");
  }

  const paid = plan === "plus" || plan === "premium";

  return (
    <div className="pr">
      <header>
        <Logo />
        <button className="pr-back" onClick={onBack}>Back</button>
      </header>
      <h1>Make your next move count</h1>
      {message && <p className="pr-note" role="alert">{message}</p>}
      <div className="pr-cards">
        {PLANS.map(p => (
          <div key={p.id} className={`pr-slot ${p.id}`}>
          <section className={`pr-card ${p.id}`}>
            <div className="pr-top">
              {p.ribbon && <div className="pr-ribbon">{p.ribbon}</div>}
              {SPARKS.map(([x, y, size]) => <i key={x} className="pr-spark" style={{ left: `${x}%`, top: `${y}%`, width: size, height: size }} />)}
              {p.id !== "free" && [0, 1, 2].map(k => (
                <span key={k} className="pr-orbit" style={{ "--d": `${k * -2}s` }} aria-hidden="true"><img src={`/${p.id}.png`} alt="" /></span>
              ))}
              {p.id === "free" ? <div className="pr-art" aria-hidden="true">♞</div>
                : <img className="pr-art" src={`/${p.id}.png`} alt="" />}
              <h2>{PLAN_NAMES[p.id].replace("Chess ", "")}</h2>
              <p>{p.line}</p>
            </div>
            <div className="pr-body">
              <div className="pr-price">{p.price}<small> / month</small></div>
              <ul>
                {p.features.map(f => <li key={f}>{Array.isArray(f) ? <span>{f[0]} <em>soon</em></span> : f}</li>)}
              </ul>
              {p.id === "free" ? <button disabled>{plan === "free" ? "Your plan" : "Free forever"}</button>
                : paid ? <button disabled={!!busy} onClick={() => manage(p.id)}>
                    {busy === p.id ? "Opening…" : plan === p.id ? "Manage or cancel" : "Switch plan"}</button>
                : <button disabled={!loggedIn || !plan || !!busy} onClick={() => upgrade(p.id)}>
                    {busy === p.id ? "Opening checkout…" : p.button}</button>}
            </div>
          </section>
            {p.id !== "free" && BURST.map((style, i) => <i key={i} className="pr-bit" style={style} aria-hidden="true" />)}
          </div>
        ))}
      </div>
      {!loggedIn && <p className="pr-note">Log in to upgrade.</p>}
      <div className="pr-compare">
        <h2>Compare plans</h2>
        <table>
          <thead>
            <tr><th scope="col">Feature</th><th scope="col" className="free">Free</th><th scope="col" className="plus">Plus</th><th scope="col" className="premium">Premium</th></tr>
          </thead>
          {COMPARE.map(([group, rows]) => (
            <tbody key={group}>
              <tr className="pr-group"><th colSpan={4} scope="colgroup">{group}</th></tr>
              {rows.map(([name, free, plus, premium, soon]) => (
                <tr key={name}><th scope="row">{name} {soon && <em>soon</em>}</th><td>{cell(free)}</td><td>{cell(plus)}</td><td>{cell(premium)}</td></tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}
