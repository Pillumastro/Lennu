import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import Review from "./Review";
import Avatar from "./Avatar";
import Flag from "./Flag";
import PlayerTags from "./PlayerTags";
import Banner from "./Banner";
import { usePerks } from "./perks";

const back = { position: "fixed", inset: 0, background: "#000a", display: "flex", justifyContent: "center", alignItems: "center", padding: 20, zIndex: 10 };
const card = { background: "#1c2023", color: "white", borderRadius: 14, padding: 28, width: "100%", maxWidth: 320, maxHeight: "90vh", overflowY: "auto", boxSizing: "border-box", textAlign: "center", fontFamily: "Arial, sans-serif" };

// Public profile of one player
export default function PlayerProfile({ player, onClose, onEdit, noGames, compact }) {
  const [games, setGames] = useState(null);
  const [limit, setLimit] = useState(10);
  const [review, setReview] = useState(null);
  const perks = usePerks(player.id);

  useEffect(() => {
    if (noGames) return;
    let active = true;
    supabase.from("games")
      .select("id, white, result, pgn, created_at, w:profiles!games_white_fkey(username), b:profiles!games_black_fkey(username)")
      .eq("status", "finished")
      .or(`white.eq.${player.id},black.eq.${player.id}`)
      .order("created_at", { ascending: false })
      .limit(limit)
      .then(({ data, error }) => {
        if (error) console.error("Player games:", error.message);
        if (active) setGames(data ?? []);
      });
    return () => { active = false; };
  }, [player.id, limit, noGames]);

  useEffect(() => {
    const onKey = e => e.key === "Escape" && (review ? setReview(null) : onClose());
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, review]);

  if (review) return (
    <div style={{ position: "fixed", inset: 0, overflow: "auto", zIndex: 20 }}>
      <Review coach={false} pgn={review.pgn} color={review.white === player.id ? "w" : "b"} onClose={() => setReview(null)} />
    </div>
  );

  return (
    <div style={back} onClick={onClose}>
      <div role="dialog" aria-modal="true" style={compact ? { ...card, maxWidth: 270, maxHeight: "75vh", padding: 20 } : card} onClick={e => e.stopPropagation()}>
        <Banner path={perks?.banner_path} height={compact ? 50 : 90} style={{ width: `calc(100% + ${compact ? 40 : 56}px)`, margin: compact ? "-20px -20px 12px" : "-28px -28px 16px" }} />
        <Avatar profile={player} size={compact ? 64 : 120} />
        <h2 style={{ color: "white", margin: "14px 0 4px" }}>{player.username}<PlayerTags id={player.id} size={17} /> <Flag code={player.country} id={player.id} /></h2>
        <p style={{ color: "#81b64c", fontSize: 22 }}>{player.elo} ELO</p>
        {player.bio && <p style={{ color: "#aaa", marginTop: 8 }}>{player.bio}</p>}
        <p style={{ color: "#aaa", marginTop: 8 }}>
          {player.wins ?? 0} wins · {player.losses ?? 0} losses · {player.draws ?? 0} draws
        </p>
        {!noGames && (
          <div style={{ marginTop: 16 }}>
            <b>Recent games</b>
            {!games && <p>Loading...</p>}
            {games?.length === 0 && <p style={{ color: "#aaa" }}>No games to show.</p>}
            {games?.map(g => (
              <button key={g.id} disabled={!g.pgn} onClick={() => setReview(g)}
                style={{ display: "block", width: "100%", marginTop: 6, padding: 10, border: "none", borderRadius: 7, background: "#343a40", color: "white", textAlign: "left", cursor: "pointer" }}>
                {(g.white === player.id ? g.b : g.w)?.username ?? "Unknown"} · {g.result} · {new Date(g.created_at).toLocaleDateString()}
              </button>
            ))}
            {games?.length === limit && <button onClick={() => setLimit(limit + 10)} style={{ marginTop: 8, background: "none", border: "none", color: "#81b64c", cursor: "pointer" }}>Load more</button>}
          </div>
        )}
        {onEdit && (
          <button onClick={onEdit} style={{ display: "block", width: "100%", marginTop: 18, background: "#81b64c", color: "white", border: "none", borderRadius: 7, padding: 12, cursor: "pointer", fontSize: 16 }}>
            Edit Profile Picture
          </button>
        )}
        <button onClick={onClose} style={{ marginTop: 18, background: "#343a40", color: "white", border: "none", borderRadius: 7, padding: "12px 24px", cursor: "pointer", fontSize: 16 }}>
          Close
        </button>
      </div>
    </div>
  );
}
