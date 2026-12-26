import { useState } from "react";
import Logo from "./Logo";
import { SPEEDS, getSpeed, setSpeed } from "./slide";

const button = { color: "white", border: "none", padding: 13, borderRadius: 7, cursor: "pointer", fontSize: 16 };

export default function Settings({ onBack, loggedIn, onLogout }) {
  const [speed, choose] = useState(getSpeed);
  return (
    <div style={{ minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 25 }}>
      <div style={{ maxWidth: 520, margin: "auto" }}>
        <Logo onHome={onBack} />
        <h2 style={{ color: "white", margin: "12px 0" }}>Settings</h2>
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
        <button style={{ ...button, background: "#343a40", width: "100%", marginTop: 24 }} onClick={onBack}>Back to menu</button>
        <button style={{ ...button, background: "#b23b36", width: "100%", marginTop: 10 }} onClick={onLogout}>
          {loggedIn ? "Log out" : "Exit guest"}
        </button>
      </div>
    </div>
  );
}
