import PlanBadge from "./PlanBadge";
import { useState } from "react";
import Logo from "./Logo";
import { SPEEDS, getSpeed, setSpeed } from "./slide";
import { PLAN_NAMES, usePlan, openPricing } from "./plan";

const button = { color: "white", border: "none", padding: 13, borderRadius: 7, cursor: "pointer", fontSize: 16 };

export default function Settings({ onBack, loggedIn, onLogout }) {
  const [speed, choose] = useState(getSpeed);
  const plan = usePlan();
  return (
    <div style={{ minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 25 }}>
      <div style={{ maxWidth: 520, margin: "auto" }}>
        <Logo onHome={onBack} />
        <h2 style={{ color: "white", margin: "12px 0" }}>Settings</h2>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, background: "#1c2023", borderRadius: 10, padding: 14, marginBottom: 20 }}>
          <span>Your plan: <PlanBadge plan={plan} /> <b>{plan ? PLAN_NAMES[plan] : "…"}</b></span>
          <button style={{ ...button, padding: "9px 14px", background: plan === "free" ? "#2f7bff" : "#343a40" }} onClick={openPricing}>{plan === "free" ? "Upgrade" : "See plans"}</button>
        </div>
        <p style={{ marginBottom: 10 }}>Piece movement speed</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(90px, 1fr))", gap: 8 }}>
          {SPEEDS.map(([name, ms]) => (
            <button key={name} aria-pressed={speed === ms} onClick={() => { setSpeed(ms); choose(ms); }}
              style={{ ...button, background: speed === ms ? "#81b64c" : "#343a40" }}>
              {name}
            </button>
          ))}
        </div>
        <p style={{ color: "#aaa", fontSize: 14, marginTop: 10 }}>Saved on this device.</p>
        <p style={{ color: "#aaa", fontSize: 14, marginTop: 10 }}>
          Diamond icon from <a href="https://www.flaticon.com/free-icons/premium" target="_blank" rel="noreferrer" style={{ color: "#81b64c" }}>Flaticon</a>
        </p>
        <button style={{ ...button, background: "#343a40", width: "100%", marginTop: 24 }} onClick={onBack}>Back to menu</button>
        <button style={{ ...button, background: "#b23b36", width: "100%", marginTop: 10 }} onClick={onLogout}>
          {loggedIn ? "Log out" : "Exit guest"}
        </button>
      </div>
    </div>
  );
}
