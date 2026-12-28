import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import SideBar from "./SideBar";
import Avatar from "./Avatar";
import Flag from "./Flag";
import NavIcon from "./NavIcon";
import PlayerTags from "./PlayerTags";
import PlayerProfile from "./PlayerProfile";
import { css } from "./Home";
import { tabCss } from "./Profile";

// "overall" is worked out from the four game modes
const TABS = [["overall", "🏆", "1Chess"], ["bullet", "🚀", "Bullet"], ["blitz", "🔥", "Blitz"], ["rapid", "🐇", "Rapid"], ["classical", "🏛️", "Classical"]];
const MEDALS = ["#ffd45e", "#d9dde3", "#e6a066"];
const PAGE = 1000; // Supabase returns at most this many rows per request
const TOP = 50;

// Best first, equal ratings share a place
function rank(rows, mode) {
  const players = new Map();
  for (const row of rows) {
    if (!row.profiles || (mode !== "overall" && row.mode !== mode)) continue;
    const p = players.get(row.user_id) ?? { id: row.user_id, profile: row.profiles, total: 0, games: 0 };
    p.total += row.rating * row.games;
    p.games += row.games;
    players.set(row.user_id, p);
  }
  const list = [...players.values()].map(p => ({ ...p, rating: Math.round(p.total / p.games) }))
    .sort((a, b) => b.rating - a.rating || a.profile.username.localeCompare(b.profile.username));
  list.forEach((p, i) => { p.place = i && p.rating === list[i - 1].rating ? list[i - 1].place : i + 1; });
  return list;
}

export default function GlobalRating({ profile, onSelect, onLogout, userId }) {
  const [tab, setTab] = useState("overall");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [player, setPlayer] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const all = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabase.from("ratings")
          .select("user_id, mode, rating, games, profiles(*)")
          .gt("games", 0)
          .order("user_id").order("mode")
          .range(from, from + PAGE - 1);
        if (!active) return;
        if (error) return setError(error.message);
        all.push(...data);
        if (data.length < PAGE) return setRows(all);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const list = rows ? rank(rows, tab) : [];
  const shown = list.filter((p, i) => i < TOP || p.id === userId);
  const mine = list.find(p => p.id === userId);
  const name = TABS.find(t => t[0] === tab)[2];

  return (
    <div className="dash">
      <style>{css + tabCss}</style>
      <SideBar profile={profile} loggedIn active="ranking" onSelect={onSelect} onLogout={onLogout} />
      <main>
        <h1 style={{ display: "flex", alignItems: "center", gap: 12, margin: "0 0 12px", color: "#eee" }}><NavIcon name="ranking" size={48} />Global Rating</h1>
        <div className="ptabs">
          {TABS.map(([key, icon, label]) => <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{icon} {label}</button>)}
        </div>

        <div className="pbox">
          {tab === "overall" && <p style={{ color: "#aaa", marginTop: 0 }}>Your average across all modes. Modes you play more count more.</p>}
          {error ? <p>Could not load ratings: {error}</p> : !rows ? <p>Loading...</p> : <>
            <p>{mine ? <>Your place: <b>#{mine.place}</b> of {list.length}</> : `Play a rated ${tab === "overall" ? "" : name.toLowerCase() + " "}game to get ranked.`}</p>
            {!list.length && <p>No ranked players yet.</p>}
            {shown.map(p => (
              <button key={p.id} className="game" onClick={() => setPlayer(p.profile)}
                style={{ width: "100%", flexWrap: "nowrap", gap: 12, padding: "8px", border: 0, borderTop: "1px solid #333a3f", background: p.id === userId ? "#3b4a2a" : "none", color: "#eee", cursor: "pointer", textAlign: "left" }}>
                <b style={{ width: 44, flexShrink: 0, color: MEDALS[p.place - 1] ?? "#b4b2af" }}>{p.place}</b>
                <Avatar profile={p.profile} size={36} />
                <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{p.profile.username} <PlayerTags id={p.id} /> <Flag code={p.profile.country} id={p.id} /></span>
                <span style={{ color: "#aaa", fontSize: 13 }}>{p.games} {p.games === 1 ? "game" : "games"}</span>
                <b style={{ width: 52, textAlign: "right", fontSize: 18 }}>{p.rating}</b>
              </button>
            ))}
          </>}
        </div>
        {player && <PlayerProfile compact player={player} onClose={() => setPlayer(null)} />}
      </main>
    </div>
  );
}
