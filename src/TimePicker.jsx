import { useState } from "react";

const t = (label, base, inc = 0, days = null) => ({ label, base, inc, days });
const GROUPS = [
  ["🚀", "Bullet", [t("1 min", 60), t("1 + 1", 60, 1), t("2 + 1", 120, 1)]],
  ["🔥", "Blitz", [t("3 min", 180), t("3 + 2", 180, 2), t("5 min", 300)]],
  ["🐇", "Rapid", [t("10 min", 600), t("10 + 5", 600, 5), t("15 + 10", 900, 10)]],
  ["🏛️", "Classical", [t("30 min", 1800), t("30 + 20", 1800, 20)]]
];
const groupOf = c => c.base + 40 * c.inc < 180 ? 0 : c.base + 40 * c.inc < 600 ? 1 : c.base + 40 * c.inc < 1500 ? 2 : 3;

const bar = { width: "100%", background: "#3c3b39", color: "white", border: "none", borderRadius: 8, padding: 16, fontSize: 18, fontWeight: "bold", cursor: "pointer", fontFamily: "inherit" };
const grid = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 };

export default function TimePicker({ onStart, busy }) {
  const [choice, setChoice] = useState(GROUPS[1][2][0]);
  const [open, setOpen] = useState(true);
  const [rated, setRated] = useState(true);
  const [custom, setCustom] = useState(false);
  const [minutes, setMinutes] = useState("20");
  const [increment, setIncrement] = useState("5");
  const whole = (v, min, max) => /^\d+$/.test(v) && +v >= min && +v <= max;
  const valid = !custom || (whole(minutes, 1, 60) && whole(increment, 0, 60));
  const time = custom ? t(`${minutes} + ${increment}`, minutes * 60, +increment) : choice;
  const [icon, name] = custom ? ["⚙️", "Custom"] : GROUPS[groupOf(choice)];

  const field = (label, value, set, min, max) => (
    <label style={{ fontSize: 13, textAlign: "left" }}>{label}
      <input type="number" min={min} max={max} value={value} onChange={e => set(e.target.value)}
        style={{ ...bar, fontSize: 15, padding: 10, marginTop: 4, boxSizing: "border-box", cursor: "text" }} />
    </label>
  );

  const option = c => (
    <button key={c.label} aria-pressed={!custom && choice.label === c.label} onClick={() => { setChoice(c); setCustom(false); }}
      style={{ ...bar, fontSize: 15, padding: "12px 4px", border: `2px solid ${!custom && choice.label === c.label ? "#81b64c" : "transparent"}` }}>
      {c.label}
    </button>
  );

  return (
    <div style={{ width: "100%", maxWidth: 320, boxSizing: "border-box", margin: "auto", background: "#262522", borderRadius: 10, padding: 12 }}>
      <button style={bar} aria-expanded={open} onClick={() => setOpen(!open)}>
        {icon} {time.label} ({name}) <span style={{ float: "right", color: "#aaa" }}>{open ? "▴" : "▾"}</span>
      </button>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "14px 0", fontWeight: "bold" }}>
        Rated
        <button role="switch" aria-checked={rated} aria-label="Rated" onClick={() => setRated(!rated)}
          style={{ width: 48, height: 26, borderRadius: 13, border: "none", padding: 3, cursor: "pointer", background: rated ? "#81b64c" : "#555", display: "flex", justifyContent: rated ? "flex-end" : "flex-start" }}>
          <span style={{ width: 20, height: 20, borderRadius: "50%", background: "white" }} />
        </button>
      </div>
      {open && (
        <>
          {GROUPS.map(([emoji, title, list]) => (
            <div key={title} style={{ textAlign: "left", marginBottom: 14 }}>
              <div style={{ marginBottom: 8, fontWeight: "bold", fontSize: 14 }}>{emoji} {title}</div>
              <div style={grid}>{list.map(option)}</div>
            </div>
          ))}
          <button aria-pressed={custom} onClick={() => setCustom(!custom)}
            style={{ ...bar, fontSize: 15, padding: 12, marginBottom: 10, border: `2px solid ${custom ? "#81b64c" : "transparent"}` }}>
            ⚙️ Custom
          </button>
          {custom && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
              {field("Minutes (1–60)", minutes, setMinutes, 1, 60)}
              {field("Increment, seconds (0–60)", increment, setIncrement, 0, 60)}
            </div>
          )}
          {!valid && <p role="alert" style={{ color: "#ff8a80", fontSize: 13 }}>Use whole numbers within the limits.</p>}
        </>
      )}
      <button disabled={busy || !valid} onClick={() => onStart({ base: time.base, inc: time.inc, rated, random: true })}
        style={{ ...bar, background: "#81b64c", fontSize: 22, opacity: busy ? 0.6 : 1 }}>
        Start Game
      </button>
      <button disabled={busy || !valid} onClick={() => onStart({ base: time.base, inc: time.inc, rated })}
        style={{ ...bar, marginTop: 8, fontSize: 16, padding: 12 }}>
        Play a friend
      </button>
    </div>
  );
}
