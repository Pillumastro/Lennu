import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { getPref } from "./prefs";

// These rules must match public.rate_game() in supabase/ratings.sql
const K = 32;
const round = x => Math.sign(x) * Math.round(Math.abs(x)); // rounds halves like Postgres does

function modeOf(game) {
  const secs = game.base_seconds + 40 * (game.increment_seconds ?? 0);
  return secs < 180 ? "bullet" : secs < 600 ? "blitz" : secs < 1500 ? "rapid" : "classical";
}

// How much White's and Black's rating would move, seen from your side
function change(white, black, color, whiteScore) {
  const w = round(K * (whiteScore - 1 / (1 + Math.pow(10, (black - white) / 400))));
  const mine = color === "w" ? white : black;
  return Math.max(100, mine + (color === "w" ? w : -w)) - mine;
}

const signed = n => (n > 0 ? "+" + n : n < 0 ? "−" + -n : "0");
const tone = n => (n > 0 ? "#81b64c" : n < 0 ? "#ff8a80" : "#ccc");
const panel = { background: "#262522", borderRadius: 10, padding: 12, fontSize: 14 };

// players: profiles by id, used before someone has a rating in this mode
export default function RatingStake({ game, userId, color, players }) {
  const [data, setData] = useState(null);
  const rated = game.rated !== false && !game.days && !!game.base_seconds && !!game.white && !!game.black && game.white !== game.black;
  const finished = game.status === "finished";
  const mode = rated ? modeOf(game) : null;

  useEffect(() => {
    setData(null);
    if (!rated) return;
    let active = true;
    const load = finished
      ? supabase.from("rating_history").select("before, rating").eq("game_id", String(game.id)).eq("user_id", userId).maybeSingle()
      : supabase.from("ratings").select("user_id, rating").eq("mode", mode).in("user_id", [game.white, game.black]);
    load.then(({ data, error }) => {
      if (error) return console.error("Rating loading error:", error.message);
      if (active) setData({ finished, rows: data });
    });
    return () => { active = false; };
  }, [game.id, game.white, game.black, finished, rated, userId]);

  if (!getPref("ratings") || !game.black) return null;
  if (!rated) return <div style={{ ...panel, color: "#aaa" }}>No rating change in this game</div>;
  if (!data || data.finished !== finished) return null;

  if (finished) {
    if (!data.rows) return null;
    const diff = data.rows.rating - data.rows.before;
    return (
      <div style={panel} role="status">
        Your {mode} rating: {data.rows.before} → <b>{data.rows.rating}</b>{" "}
        <b style={{ color: tone(diff) }}>({signed(diff)})</b>
      </div>
    );
  }

  const rating = id => data.rows.find(r => r.user_id === id)?.rating ?? (players[id] ? players[id].elo ?? 1200 : null);
  const white = rating(game.white), black = rating(game.black);
  if (white == null || black == null) return null;
  return (
    <div style={panel}>
      <div style={{ color: "#aaa", marginBottom: 8 }}>Your {mode} rating: <b style={{ color: "white" }}>{color === "w" ? white : black}</b></div>
      <div style={{ display: "flex", gap: 6 }}>
        {[["Win", 1], ["Draw", 0.5], ["Loss", 0]].map(([label, score]) => {
          const n = change(white, black, color, color === "w" ? score : 1 - score);
          return (
            <div key={label} style={{ flex: 1, background: "#1c2023", borderRadius: 8, padding: "6px 0" }}>
              <div style={{ color: "#aaa", fontSize: 12 }}>{label}</div>
              <b style={{ fontSize: 18, color: tone(n) }}>{signed(n)}</b>
            </div>
          );
        })}
      </div>
    </div>
  );
}
