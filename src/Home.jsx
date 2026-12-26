import { useState, useEffect } from "react";
import { supabase } from "./supabase";
import Logo from "./Logo";
import Avatar from "./Avatar";
import PlayerProfile from "./PlayerProfile";

const page = { minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 25 };
const box = { maxWidth: 520, margin: "auto" };
const item = { display: "block", width: "100%", textAlign: "left", background: "#1c2023", color: "white", border: "1px solid #2f3437", borderRadius: 8, padding: 18, marginBottom: 10, fontSize: 18, cursor: "pointer" };
const link = { background: "none", border: "none", color: "#81b64c", cursor: "pointer", fontSize: 16, padding: 0 };

export function Menu({ profile, loggedIn, onSelect, onLogout }) {
  const [showProfile, setShowProfile] = useState(false);
  const options = [
    ["online", "Play Online", "Invite a friend with a link", !loggedIn],
    ["bots", "Play Bots", "Coming soon", true],
    ["board", "Practice board", "Two players on one screen", false],
    ["history", "Game history", "Your finished online games", !loggedIn],
    ["stats", "Stats", "Wins, losses and draws", !loggedIn],
    ["avatar", "Edit Profile Picture", "Upload a photo or pick an avatar", !profile]
  ];
  return (
    <div style={page}>
      <div style={box}>
        <h1 style={{ color: "#81b64c" }}>1CHESS</h1>
        {profile ? (
          <button onClick={() => setShowProfile(true)}
            style={{ ...link, color: "#aaa", display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <Avatar profile={profile} size={48} />
            {profile.username}, {profile.elo} ELO
          </button>
        ) : (
          <p>{loggedIn ? "" : "Playing as guest. Log in for online play and history."}</p>
        )}
        {showProfile && profile && <PlayerProfile player={profile} onClose={() => setShowProfile(false)} onEdit={() => onSelect("avatar")} />}
        {options.map(([id, title, note, off]) => (
          <button key={id} disabled={off} onClick={() => onSelect(id)}
            style={{ ...item, opacity: off ? 0.45 : 1, cursor: off ? "default" : "pointer" }}>
            {title}
            <div style={{ color: "#aaa", fontSize: 14, marginTop: 4 }}>{note}</div>
          </button>
        ))}
        <button style={link} onClick={onLogout}>{loggedIn ? "Log out" : "Exit guest"}</button>
      </div>
    </div>
  );
}

export function Records({ userId, view, onBack }) {
  const [games, setGames] = useState(null);
  const [error, setError] = useState("");
  const [player, setPlayer] = useState(null);

  useEffect(() => {
    let active = true;
    supabase.from("games")
      .select("id, white, result, created_at, w:profiles!games_white_fkey(*), b:profiles!games_black_fkey(*)")
      .eq("status", "finished")
      .or(`white.eq.${userId},black.eq.${userId}`)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError(error.message);
        else setGames(data);
      });
    return () => { active = false; };
  }, [userId]);

  // Result text comes from the chess Edge Function
  const rows = (games ?? []).map(g => {
    const mine = g.white === userId ? "White" : "Black";
    const outcome = g.result === "Draw" ? "Draw" : g.result?.startsWith(mine) ? "Win" : "Loss";
    const opponent = mine === "White" ? g.b : g.w;
    return { id: g.id, outcome, opponent, mine, date: new Date(g.created_at).toLocaleDateString() };
  });
  const count = o => rows.filter(r => r.outcome === o).length;

  return (
    <div style={page}>
      <div style={box}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <Logo onHome={onBack} />
          <button style={link} onClick={onBack}>Back to menu</button>
        </div>
        <h2>{view === "stats" ? "Stats" : "Game history"}</h2>
        {error && <p style={{ color: "#f0c674" }}>Could not load games: {error}</p>}
        {!games && !error && <p>Loading...</p>}
        {games && !rows.length && <p>No finished games yet. Play a friend to get started.</p>}
        {view === "stats" && rows.length > 0 && (
          <>
            <p>Games played: {rows.length}</p>
            <p>Wins: {count("Win")}</p>
            <p>Losses: {count("Loss")}</p>
            <p>Draws: {count("Draw")}</p>
            <p>Win rate: {Math.round(100 * count("Win") / rows.length)}%</p>
          </>
        )}
        {view === "history" && rows.map(r => (
          <div key={r.id} style={{ ...item, cursor: "default" }}>
            {r.outcome} vs{" "}
            {r.opponent ? (
              <button onClick={() => setPlayer(r.opponent)}
                style={{ ...link, color: "white", fontSize: 18, display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Avatar profile={r.opponent} size={32} />
                {r.opponent.username}
              </button>
            ) : "Unknown"}
            <div style={{ color: "#aaa", fontSize: 14, marginTop: 4 }}>You played {r.mine}, started {r.date}</div>
          </div>
        ))}
        {player && <PlayerProfile player={player} onClose={() => setPlayer(null)} />}
      </div>
    </div>
  );
}
