import PlanBadge from "./PlanBadge";
import { getPref } from "./prefs";
import Customize from "./Customize";
import Banner from "./Banner";
import { usePerks } from "./perks";
import Avatar from "./Avatar";
import Flag, { CountrySelect } from "./Flag";
import Logo from "./Logo";
import SideBar from "./SideBar";
import Review from "./Review";
import HistoryBoard from "./HistoryBoard";
import PlayerProfile from "./PlayerProfile";
import Ratings from "./Ratings";
import { css } from "./Home";
import { loadBotGames } from "./saves";
import ProfileEditor from "./ProfileEditor";
import { usePlan } from "./plan";
import { useState, useEffect } from "react";
import "./profile.css";
import { supabase } from "./supabase";

const field = { display: "block", width: "100%", boxSizing: "border-box", padding: 13, margin: "8px 0 6px", borderRadius: 7, border: "1px solid #444", background: "#111315", color: "white", fontSize: 16, fontFamily: "inherit" };
const button = { background: "#81b64c", color: "white", border: "none", padding: 13, borderRadius: 7, cursor: "pointer", width: "100%", fontSize: 16, marginTop: 12 };
const note = { color: "#aaa", fontSize: 14, margin: "0 0 16px" };
const day = date => new Date(date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

// Two crossed swords, shown in place of "vs"
const Swords = () => (
  <svg role="img" aria-label="versus" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#cfd4d9" strokeWidth="2" strokeLinecap="round" style={{ verticalAlign: "middle", marginRight: 8 }}>
    {[undefined, "matrix(-1 0 0 1 24 0)"].map((mirror, i) => (
      <g key={i} transform={mirror}>
        <path d="M3 3 L6.5 4 L16 13.5 L13.5 16 L4 6.5 Z" fill="#cfd4d9" strokeWidth="1" strokeLinejoin="round" />
        <path d="M11.5 18 L18 11.5 M15.5 15.5 L20 20" />
        <circle cx="20.5" cy="20.5" r="1" />
      </g>
    ))}
  </svg>
);

function ProfileForm({ profile, onSaved, onBack }) {
  const [name, setName] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const nextChange = profile.username_changed_at && new Date(new Date(profile.username_changed_at).getTime() + 30 * 86400000);
  const locked = nextChange > new Date();

  async function saveCountry(country) {
    const { data, error } = await supabase.from("profiles")
      .update({ country: country || null }).eq("id", profile.id).select("*").single();
    if (error) return setMessage(error.message);
    onSaved(data);
    setMessage("Country saved.");
  }

  async function save(e) {
    e.preventDefault();
    const username = name.trim();
    if (username !== profile.username && !window.confirm(`Change your name to ${username}? You cannot change it again for 30 days.`)) return;
    setSaving(true);
    setMessage("");
    const { data, error } = await supabase.rpc("update_profile", { new_username: username, new_bio: bio.trim() });
    setSaving(false);
    if (error) return setMessage(error.message);
    onSaved(data);
    setMessage("Profile saved.");
  }

  if (editing) return <ProfileEditor profile={profile} onSaved={onSaved} onClose={() => setEditing(false)} />;

  return (
    <div style={{ minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 25 }}>
      <div style={{ maxWidth: 520, margin: "0 auto 12px" }}><Logo onHome={onBack} /></div>
      <form onSubmit={save} style={{ maxWidth: 520, margin: "auto", background: "#1c2023", padding: 28, borderRadius: 12 }}>
        <div style={{ textAlign: "center" }}>
          <Avatar profile={profile} size={120} />
          <button type="button" style={{ ...button, marginBottom: 12 }} onClick={() => setEditing(true)}>Edit Profile Picture</button>
        </div>
        <h2>{profile.username} <Flag code={profile.country} id={profile.id} /></h2>
        <p style={{ color: "#81b64c" }}>{profile.elo} ELO</p>
        {profile.joined_at && <p style={note}>Joined {day(profile.joined_at)}</p>}

        <label>Username
          <input style={{ ...field, opacity: locked ? 0.5 : 1 }} value={name} disabled={locked} required
            pattern="[A-Za-z0-9_]{3,16}" maxLength={16} onChange={e => setName(e.target.value)} />
        </label>
        <p style={note}>{locked ? `You can change your name again on ${day(nextChange)}.` : "You can change your name once every 30 days."}</p>

        <label>Country
          <CountrySelect value={profile.country ?? ""} onChange={saveCountry} style={{ ...field, marginBottom: 16 }} />
        </label>

        <label>Bio
          <textarea style={{ ...field, resize: "vertical" }} rows={4} maxLength={200} value={bio} onChange={e => setBio(e.target.value)} />
        </label>
        <p style={note}>{bio.length}/200</p>

        <button style={button} disabled={saving}>{saving ? "Saving..." : "Save profile"}</button>
        {message && <p style={{ color: "#f0c674" }}>{message}</p>}
        <button type="button" style={{ ...button, background: "#343a40" }} onClick={onBack}>Back to profile</button>
      </form>
    </div>
  );
}

export const tabCss = `
.pbox { background: #22272b; border-radius: 10px; padding: 16px; margin-bottom: 12px; }
.phead { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; }
.phead h1 { margin: 0; font-size: 28px; color: #eee; overflow-wrap: anywhere; }
.phead > div { flex: 1; min-width: 160px; }
.pbtn { border: 0; border-radius: 7px; padding: 11px 14px; font-weight: bold; color: white; background: #343a40; cursor: pointer; }
.ptabs { display: flex; border-bottom: 1px solid #333a3f; margin-bottom: 12px; overflow-x: auto; }
.ptabs button { background: none; border: 0; border-bottom: 3px solid transparent; color: #eee; font-weight: bold; padding: 12px; cursor: pointer; flex-shrink: 0; }
.ptabs button[aria-pressed="true"] { border-color: #81b64c; }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; margin-bottom: 12px; }
.stats .pbox { margin: 0; }
.stats b { display: block; font-size: 26px; }
.game { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; min-height: 48px; border-top: 1px solid #333a3f; }
`;
const MODES = [["bullet", "Bullet"], ["blitz", "Blitz"], ["rapid", "Rapid"], ["classical", "Classical"]];
const TABS = ["Overview", "Ratings", "Games", "Achievements", "Clubs"];
const PAGE = 1000; // Supabase returns at most this many rows per request

export default function Profile({ profile, onSaved, onSelect, onLogout, initialTab = "Overview" }) {
  const [tab, setTab] = useState(initialTab);
  const [mode, setMode] = useState("");
  const [games, setGames] = useState(null);
  const [error, setError] = useState("");
  const [shown, setShown] = useState(20);
  const [review, setReview] = useState(null);
  const [player, setPlayer] = useState(null);
  const id = profile.id;
  const plan = usePlan();
  const perks = usePerks(id);
  const [ratings, setRatings] = useState(null);

  useEffect(() => {
    let active = true;
    supabase.from("ratings").select("mode, rating, games").eq("user_id", id)
      .then(({ data }) => active && data && setRatings(data));
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    let active = true;
    async function load() {
      const all = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabase.from("games")
          .select("id, white, status, result, pgn, created_at, w:profiles!games_white_fkey(*), b:profiles!games_black_fkey(*)")
          .in("status", ["finished", "active"])
          .or(`white.eq.${id},black.eq.${id}`)
          .order("created_at", { ascending: false })
          .range(from, from + PAGE - 1);
        if (!active) return;
        if (error) return setError(error.message);
        all.push(...data);
        if (data.length < PAGE) return setGames(all);
      }
    }
    load();
    return () => { active = false; };
  }, [id]);

  const close = () => setMode("");
  if (mode === "picture") return <ProfileEditor profile={profile} onSaved={onSaved} onClose={close} />;
  if (mode === "customize") return (
    <div className="dash">
      <style>{css + tabCss}</style>
      <SideBar profile={profile} loggedIn active={tab === "Ratings" ? "leaderboard" : "profile"} onSelect={onSelect} onLogout={onLogout} />
      <main><Customize profile={profile} onClose={close} /></main>
    </div>
  );
  if (mode === "form") return <ProfileForm profile={profile} onSaved={onSaved} onBack={close} />;
  if (review) return <Review pgn={review.pgn} color={review.color} onClose={() => setReview(null)} />;

  const outcome = (result, side) => result === "1/2-1/2" || result === "Draw" ? "Draw"
    : (side === "White" ? result === "1-0" : result === "0-1") || result?.startsWith(side) ? "Win" : "Loss";
  const online = (games ?? []).map(g => {
    const side = g.white === id ? "White" : "Black";
    return { id: g.id, pgn: g.pgn, color: side[0].toLowerCase(), time: Date.parse(g.created_at),
      opponent: side === "White" ? g.b : g.w, outcome: g.status === "finished" ? outcome(g.result, side) : "Unfinished" };
  });
  const bots = loadBotGames(id).map(g => ({ id: "bot-" + g.id, pgn: g.pgn, color: g.color, time: new Date(g.date).getTime(),
    bot: g.elo, outcome: g.result === "*" ? "Unfinished" : outcome(g.result, g.color === "w" ? "White" : "Black") }));
  const all = [...online, ...bots].sort((a, b) => b.time - a.time);
  const done = online.filter(g => g.outcome !== "Unfinished");
  const count = o => done.filter(g => g.outcome === o).length;

  const row = g => (
    <div key={g.id} className="game" style={{ cursor: g.pgn && g.outcome !== "Unfinished" ? "pointer" : "default" }}
      onClick={() => g.pgn && g.outcome !== "Unfinished" && setReview(g)}>
      {/* Final position (or latest, if unfinished) from your side, with the last move highlighted */}
      <div style={{ width: 128, flexShrink: 0, paddingBottom: 10 }}><HistoryBoard pgn={g.pgn} flip={g.color === "b"} /></div>
      <span><Swords /> {g.opponent ? <button className="pbtn" onClick={e => { e.stopPropagation(); setPlayer(g.opponent); }}><Avatar profile={g.opponent} size={24} /> {g.opponent.username}</button> : g.bot ? `Stockfish, ${g.bot}` : "Unknown"}</span>
      <span style={{ color: g.outcome === "Win" ? "#81b64c" : g.outcome === "Loss" ? "#e0655f" : "#aaa" }}>{g.outcome}</span>
      <span style={{ color: "#aaa" }}>{new Date(g.time).toLocaleDateString()}</span>
      <button className="pbtn" disabled={!g.pgn || g.outcome === "Unfinished"} onClick={() => setReview(g)}>Review</button>
    </div>
  );
  const list = (rows, empty) => error ? <p>Could not load games: {error}</p> : !games ? <p>Loading...</p> : rows.length ? rows.map(row) : <p>{empty}</p>;

  return (
    <div className="dash">
      <style>{css + tabCss}</style>
      <SideBar profile={profile} loggedIn active={tab === "Ratings" ? "leaderboard" : "profile"} onSelect={onSelect} onLogout={onLogout} />
      <main>
        <header className="pbox pcard">
          <Banner path={perks?.banner_path} height={160} style={{ borderRadius: 8, marginBottom: 16 }} />
          <div className="ptop">
            <div className="ppic">
              <Avatar profile={profile} size={104} />
              {perks && getPref("badges") && <span className="pplan"><PlanBadge plan={perks.plan} color={perks.badge_color} size={34} /></span>}
            </div>
            <div className="pwho">
              <h1>{profile.username}{perks?.emoji && <span>{perks.emoji}</span>} <Flag code={profile.country} id={id} /></h1>
              {profile.joined_at && <p>Joined {day(profile.joined_at)}</p>}
              {profile.bio && <p>{profile.bio}</p>}
            </div>
            <div className="pbtns">
              {plan && <button className="gold" onClick={() => onSelect("pricing")}>{plan === "free" ? "Upgrade" : "See plans"}</button>}
              <button onClick={() => setMode("customize")}>Customize</button>
              <button onClick={() => setMode("picture")}>Edit picture</button>
              <button onClick={() => setMode("form")}>Edit profile</button>
            </div>
          </div>
          <div className="pratings">
            {MODES.map(([key, label]) => {
              const r = ratings?.find(x => x.mode === key);
              return <div key={key}>{label}<b>{r ? r.rating : "–"}</b><small>{!ratings ? "" : r ? `${r.games} ${r.games === 1 ? "game" : "games"}` : "No games yet"}</small></div>;
            })}
          </div>
        </header>
        <div className="ptabs">{TABS.map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>

        {tab === "Overview" && <>
          <div className="stats">
            {[["Online games", done.length], ["Wins", count("Win")], ["Losses", count("Loss")], ["Draws", count("Draw")],
              ["Win rate", done.length ? Math.round(100 * count("Win") / done.length) + "%" : "—"]].map(([label, value]) =>
              <div key={label} className="pbox">{label}<b>{games ? value : "—"}</b></div>)}
          </div>
          <div className="pbox"><h3>Latest 10 games</h3>{list(all.slice(0, 10), "No games yet.")}</div>
        </>}
        {tab === "Games" && <div className="pbox">
          {list(all.slice(0, shown), "No games yet.")}
          {shown < all.length && <button className="pbtn" onClick={() => setShown(shown + 20)}>Load more games</button>}
        </div>}
        {tab === "Achievements" && <div className="pbox">Achievements aren't available yet.</div>}
        {tab === "Ratings" && <Ratings userId={id} />}
        {tab === "Clubs" && <div className="pbox">Clubs aren't available yet.</div>}
        {player && <PlayerProfile player={player} onClose={() => setPlayer(null)} />}
      </main>
    </div>
  );
}
