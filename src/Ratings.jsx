import { useEffect, useState } from "react";
import { supabase } from "./supabase";

const MODES = [["bullet", "🚀", "Bullet"], ["blitz", "🔥", "Blitz"], ["rapid", "🐇", "Rapid"], ["classical", "🏛️", "Classical"]];
const MEDALS = ["#ffd45e", "#d9dde3", "#e6a066"];

function Graph({ points }) {
  const low = Math.min(...points), span = Math.max(...points) - low || 1;
  const line = points.map((p, i) => `${i ? "L" : "M"}${(i * 400 / (points.length - 1)).toFixed(1)} ${(48 - (p - low) / span * 40).toFixed(1)}`).join(" ");
  return (
    <svg width="100%" height="56" viewBox="0 0 400 56" preserveAspectRatio="none" aria-hidden="true">
      <path d={`${line} L400 56 L0 56 Z`} fill="#2f3a3d" />
      <path d={line} fill="none" stroke="#7fd8f5" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// Rating cards with a 30-day graph for each mode, and the global leaderboard
export default function Ratings({ userId }) {
  const [mode, setMode] = useState("blitz");
  const [data, setData] = useState(null);
  const [board, setBoard] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    Promise.all([
      supabase.from("ratings").select("mode, rating, games").eq("user_id", userId),
      // Each mode is fetched on its own, newest first, so a busy mode cannot crowd out the others
      ...MODES.map(([key]) => supabase.from("rating_history").select("before, rating")
        .eq("user_id", userId).eq("mode", key).gte("created_at", since)
        .order("created_at", { ascending: false }).limit(200))
    ]).then(([now, ...history]) => {
      if (!active) return;
      const failed = [now, ...history].find(r => r.error);
      if (failed) return setError(failed.error.message);
      setData(Object.fromEntries(MODES.map(([key], i) => {
        const rows = [...history[i].data].reverse();
        const current = now.data.find(r => r.mode === key);
        return [key, current && { rating: current.rating, points: rows.length ? [rows[0].before, ...rows.map(r => r.rating)] : [current.rating, current.rating] }];
      })));
    });
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    let active = true;
    setBoard(null);
    supabase.rpc("leaderboard", { p_mode: mode }).then(({ data, error }) => {
      if (!active) return;
      if (error) return setError(error.message);
      setBoard(data);
    });
    return () => { active = false; };
  }, [mode]);

  if (error) return <div className="pbox">Could not load ratings: {error}</div>;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16, alignItems: "start" }}>
      <div style={{ display: "grid", gap: 12 }}>
        {MODES.map(([key, icon, name]) => {
          const card = data?.[key];
          const change = card ? card.rating - card.points[0] : 0;
          return (
            <button key={key} aria-pressed={mode === key} onClick={() => setMode(key)}
              style={{ display: "grid", gap: 10, textAlign: "left", padding: 16, borderRadius: 8, background: "#262421", color: "#fff", cursor: "pointer", fontFamily: "inherit", border: `2px solid ${mode === key ? "#81b64c" : "transparent"}` }}>
              <span style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <span style={{ fontSize: 32 }}>{icon}</span>
                <span>
                  <span style={{ display: "block", fontSize: 14, color: "#b4b2af" }}>{name}</span>
                  <b style={{ fontSize: 28 }}>{!data ? "…" : card ? card.rating : "—"}</b>
                  {change !== 0 && <span style={{ marginLeft: 8, color: change > 0 ? "#9fd36a" : "#ff8f87" }}>{change > 0 ? "↑" : "↓"} {Math.abs(change)}</span>}
                </span>
              </span>
              {card ? <Graph points={card.points} /> : data && <span style={{ fontSize: 13, color: "#b4b2af" }}>No rated games yet</span>}
            </button>
          );
        })}
      </div>
      <div style={{ background: "#262421", borderRadius: 8, padding: 12 }}>
        <h3 style={{ margin: "4px 8px 12px" }}>Global leaderboard · {MODES.find(m => m[0] === mode)[2]}</h3>
        {!board ? <p>Loading...</p> : !board.length ? <p>No ranked players yet.</p> : board.map(row => (
          <div key={row.user_id} style={{ display: "flex", gap: 12, padding: "10px 8px", borderRadius: 6, background: row.user_id === userId ? "#3b4a2a" : "none" }}>
            <b style={{ width: 40, color: MEDALS[row.place - 1] ?? "#b4b2af" }}>{row.place}</b>
            <span style={{ flex: 1 }}>{row.username}</span>
            <b>{row.rating}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
