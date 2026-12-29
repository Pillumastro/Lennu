import PlanCard from "./PlanCard";
import { useState } from "react";
import Logo from "./Logo";
import { SPEEDS, getSpeed, setSpeed } from "./slide";
import { usePlan } from "./plan";

const button = { color: "white", border: "none", padding: 13, borderRadius: 7, cursor: "pointer", fontSize: 16 };

export default function Settings({ onBack, loggedIn, onLogout }) {
  const [speed, choose] = useState(getSpeed);
  const plan = usePlan();
  return (
    <div style={{ minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 25 }}>
      <div style={{ maxWidth: 520, margin: "auto" }}>
        <Logo onHome={onBack} />
        <h2 style={{ color: "white", margin: "12px 0" }}>Settings</h2>
        <PlanCard plan={plan} />
        <p style={{ marginBottom: 10 }}>Piece movement speed</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 4, background: "#1c2023", padding: 4, borderRadius: 12 }}>
          {SPEEDS.map(([name, ms]) => (
            <button key={name} aria-pressed={speed === ms} onClick={() => { setSpeed(ms); choose(ms); }}
              style={{ ...button, padding: "11px 2px", fontSize: 14, fontWeight: speed === ms ? 700 : 400, color: speed === ms ? "#10200a" : "#a4a9b0", background: speed === ms ? "#81b64c" : "none" }}>
              {name}
            </button>
          ))}
        </div>
        <p style={{ color: "#aaa", fontSize: 14, marginTop: 10 }}>Saved on this device.</p>
        <p style={{ color: "#aaa", fontSize: 14, marginTop: 10 }}>
          Diamond icon from <a href="https://www.flaticon.com/free-icons/premium" target="_blank" rel="noreferrer" style={{ color: "#81b64c" }}>Flaticon</a>
        </p>
        <button style={{ ...button, background: "#343a40", width: "100%", marginTop: 24 }} onClick={onBack}>Back to menu</button>
        <button style={{ ...button, background: "none", border: "1px solid #b23b36", color: "#ff8d86", width: "100%", marginTop: 10 }} onClick={onLogout}>
          {loggedIn ? "Log out" : "Exit guest"}
        </button>
      </div>
    </div>
  );
}
