import { useState } from "react";
import SideBar from "./SideBar";
import Square, { wood } from "./Square";
import PlanBadge from "./PlanBadge";
import Flag from "./Flag";
import { css } from "./Home";
import { SPEEDS, getSpeed, setSpeed } from "./slide";
import { soundOn, setSound, previewSound } from "./sounds";
import { PIECES, THEMES, DEFAULTS, getPref, setPref } from "./prefs";
import { PLAN_NAMES, usePlan, openPricing } from "./plan";
import { supabase } from "./supabase";
import "./settings.css";

const TABS = [
  ["board", "♟\uFE0E", "Board & pieces", "Make the chess set yours."],
  ["play", "⚔\uFE0E", "Gameplay", "How moves, clocks, puzzles and reviews behave."],
  ["interface", "✨", "Interface", "What you see around the board."],
  ["social", "🤝", "Social", "What other players can ask you during a game."],
  ["membership", "💎", "Membership", "Your plan and billing."],
  ["access", "👁\uFE0E", "Accessibility", "Sound, motion and readability."]
];

// A small opening position to preview the board on
const PREVIEW = [
  [null, null, ["k", "b"], ["n", "b"]],
  [["p", "b"], null, null, ["p", "b"]],
  [null, ["n", "w"], ["p", "w"], null],
  [["k", "w"], ["q", "w"], null, ["r", "w"]]
];

function Preview() {
  return (
    <div className="st-preview" aria-label="Board preview" role="img">
      {PREVIEW.flatMap((row, r) => row.map((p, c) => (
        <div key={r * 4 + c} className="cg-wrap" style={{ background: wood((r + c) % 2 === 0) }}>
          <Square piece={p && { type: p[0], color: p[1] }} square="" index={-1} light={(r + c) % 2 === 0} dot={r === 1 && c === 2} />
        </div>
      )))}
    </div>
  );
}

const Row = ({ title, note, children }) => (
  <div className="st-row">
    <span><b>{title}</b>{note && <small>{note}</small>}</span>
    {children}
  </div>
);

// Outside the page component, so it keeps keyboard focus when clicked
const Switch = ({ on, label, onClick }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} className="st-switch" onClick={onClick}><i /></button>
);

export default function Settings({ profile, loggedIn, onSelect, onLogout }) {
  const [tab, setTab] = useState("board");
  const [, redraw] = useState(0);
  const [message, setMessage] = useState("");
  const [asking, setAsking] = useState("");
  const plan = usePlan();
  const paid = plan === "plus" || plan === "premium";

  const change = (name, value) => { setPref(name, value); redraw(n => n + 1); };
  // A function, not a component, so a switch keeps keyboard focus when clicked
  const toggle = (name, title, note) => (
    <Row title={title} note={note}><Switch on={getPref(name)} label={title} onClick={() => change(name, !getPref(name))} /></Row>
  );

  // Stripe's own page: receipts, payment method, switching and cancelling
  async function billing() {
    setMessage("Opening billing…");
    const { data, error } = await supabase.functions.invoke("billing");
    if (data?.url) return window.location.assign(data.url);
    const details = await error?.context?.json?.().catch(() => null);
    setMessage(details?.error || details?.message || error?.message || "Could not open billing.");
  }

  function reset(what) {
    try {
      if (what === "puzzles") localStorage.removeItem("1chess-puzzles");
      if (what === "bots") {
        const all = JSON.parse(localStorage.getItem("1chess-bot-games") ?? "[]");
        localStorage.setItem("1chess-bot-games", JSON.stringify(all.filter(g => g.userId !== profile?.id)));
      }
      if (what === "settings") {
        Object.entries(DEFAULTS).forEach(([name, value]) => setPref(name, value));
        setSpeed(500);
        setSound(true);
      }
      setMessage("Done.");
    } catch {
      setMessage("Your browser blocked storage, so nothing was changed.");
    }
    setAsking("");
  }
  const danger = (id, title, note) => (
    <Row title={title} note={note}>
      {asking === id
        ? <span className="st-pair"><button className="st-btn red" onClick={() => reset(id)}>Yes, reset</button><button className="st-btn" onClick={() => setAsking("")}>Cancel</button></span>
        : <button className="st-btn" onClick={() => { setAsking(id); setMessage(""); }}>Reset</button>}
    </Row>
  );

  const current = TABS.find(t => t[0] === tab);

  return (
    <div className="dash">
      <style>{css}</style>
      <SideBar profile={profile} loggedIn={loggedIn} active="settings" onSelect={onSelect} />
      <main>
        <h1 className="st-title">Settings</h1>
        <div className="st">
          <nav className="st-tabs">
            {TABS.map(([id, icon, name]) => (
              <button key={id} aria-pressed={tab === id} onClick={() => { setTab(id); setMessage(""); setAsking(""); }}><span aria-hidden="true">{icon}</span>{name}</button>
            ))}
          </nav>
          <section className="st-panel">
            <h2>{current[2]}</h2>
            <p className="st-intro">{current[3]}</p>

            {tab === "board" && <>
              <Preview />
              <h3>Board</h3>
              <div className="st-picks">
                {Object.entries(THEMES).map(([id, t]) => (
                  <button key={id} aria-pressed={getPref("theme") === id} onClick={() => change("theme", id)}>
                    <i style={{ background: t.picture ? "url(/wood-light.jpg)" : `linear-gradient(135deg, ${t.colours[0]} 50%, ${t.colours[1]} 50%)` }} />{t.name}
                  </button>
                ))}
              </div>
              <h3>Pieces</h3>
              <div className="st-chips">
                {Object.entries(PIECES).map(([id, p]) => <button key={id} aria-pressed={getPref("pieces") === id} onClick={() => change("pieces", id)}>{p.name}</button>)}
              </div>
              <h3>Piece movement speed</h3>
              <div className="st-chips">
                {SPEEDS.map(([name, ms]) => <button key={name} aria-pressed={getSpeed() === ms} onClick={() => { setSpeed(ms); redraw(n => n + 1); }}>{name}</button>)}
              </div>
              {toggle("coords", "Show coordinates", "Letters and numbers on the board edge.")}
              {toggle("legal", "Show legal moves", "Dots and rings on squares you can move to.")}
            </>}

            {tab === "play" && <>
              <h3>Moves</h3>
              {toggle("premoves", "Premoves", "Line up your reply while your opponent thinks.")}
              {toggle("autoQueen", "Always promote to a queen", "Skips the piece picker.")}
              {toggle("confirmMove", "Confirm each move", "Online games only. Your clock keeps running while you decide.")}
              {toggle("confirmResign", "Confirm resigning", "Asks before you give up a game.")}
              <h3>Clock</h3>
              {toggle("lowTime", "Low-time warning", "Red clock and a sound under 20 seconds.")}
              <h3>Puzzles</h3>
              {toggle("nextPuzzle", "Next puzzle by itself", "In practice, moves on after you solve one.")}
              <h3>Game review</h3>
              {toggle("evalBar", "Evaluation bar")}
              {toggle("bestArrow", "Best move arrow")}
              {toggle("moveIcons", "Icons in the move list", "Brilliant, blunder and the rest.")}
              <h3>Start over</h3>
              {danger("puzzles", "Puzzle progress", "Solved puzzles and streak on this device.")}
              {loggedIn && danger("bots", "Bot game history", "Your finished bot games on this device.")}
            </>}

            {tab === "interface" && <>
              {toggle("focus", "Focus mode", "Hides the side menu while a bot or online game is on.")}
              {toggle("ratings", "Ratings during games", "Shows the ELO next to names in online games.")}
              {toggle("badges", "Membership badges", "Shows badges next to player names.")}
              <p className="st-sample">{profile?.username ?? "PlayerName"} {getPref("badges") && <PlanBadge plan="premium" />} <Flag code={profile?.country ?? "FI"} look={null} /></p>
              {toggle("flagMotion", "Animated flags", "Waving, glowing and countryball styles.")}
              {danger("settings", "All settings", "Puts every option on this page back to how it was.")}
            </>}

            {tab === "social" && <>
              {toggle("draws", "Allow draw offers", "When off, offers are declined for you.")}
              {toggle("rematches", "Allow rematch requests", "When off, requests are declined for you.")}
              <p className="st-intro">Friends, chat and challenge privacy aren't part of 1Chess yet.</p>
            </>}

            {tab === "membership" && <>
              <div className="st-plan">
                <span><PlanBadge plan={plan} size={28} /> <b>{plan ? PLAN_NAMES[plan] : "…"}</b></span>
                <button className="st-btn green" onClick={openPricing}>{paid ? "See plans" : "Upgrade"}</button>
              </div>
              {paid && <Row title="Billing and receipts" note="Payment history, payment method and cancelling, on Stripe's secure page.">
                <button className="st-btn" onClick={billing}>Open billing</button>
              </Row>}
              {plan === "free" && <p className="st-intro">You're on the free plan, so there is nothing to bill.</p>}
              <p className="st-credit">Diamond icon from <a href="https://www.flaticon.com/free-icons/premium" target="_blank" rel="noreferrer">Flaticon</a></p>
            </>}

            {tab === "access" && <>
              <h3>Sound</h3>
              <Row title="Play sounds"><Switch on={soundOn()} label="Play sounds" onClick={() => { setSound(!soundOn()); redraw(n => n + 1); }} /></Row>
              <Row title={`Volume ${getPref("volume")}%`}>
                <span className="st-pair">
                  <input type="range" min="0" max="100" step="5" aria-label="Volume" value={getPref("volume")} disabled={!soundOn()} onChange={e => change("volume", Number(e.target.value))} />
                  <button className="st-btn" disabled={!soundOn()} onClick={previewSound}>Test</button>
                </span>
              </Row>
              <h3>Seeing and motion</h3>
              {toggle("calm", "Reduce motion", "No sliding pieces, waving flags or glinting badges.")}
              {toggle("bigCoords", "Larger coordinates")}
              {toggle("boldHints", "High-contrast move hints", "Blue dots and rings.")}
            </>}

            {message && <p className="st-message" role="status">{message}</p>}
          </section>
        </div>
        <p className="st-credit">Settings are saved on this device.</p>
        <button className="st-btn red" onClick={onLogout}>{loggedIn ? "Log out" : "Exit guest"}</button>
      </main>
    </div>
  );
}
