import Avatar from "./Avatar";
import Flag from "./Flag";
import Logo from "./Logo";
import Review from "./Review";
import Analysis from "./Analysis";
import SideBar from "./SideBar";
import Stats from "./Stats";
import HistoryBoard from "./HistoryBoard";
import { loadBotGames } from "./saves";
import PlayerProfile from "./PlayerProfile";
import { useState, useEffect } from "react";
import { supabase } from "./supabase";
import { Chess } from "chess.js";
import Square, { wood } from "./Square";
import { loadBot } from "./saves";
import PUZZLES from "./puzzles.json";
import PlatformStats from "./PlatformStats";
import { PUZZLE_COUNT } from "./puzzleCount";
import "./home.css";

const page = { minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 25 };
const box = { maxWidth: 520, margin: "auto" };
const item = { display: "block", width: "100%", textAlign: "left", background: "#1c2023", color: "white", border: "1px solid #2f3437", borderRadius: 8, padding: 18, marginBottom: 10, fontSize: 18, cursor: "pointer" };
const link = { background: "none", border: "none", color: "#81b64c", cursor: "pointer", fontSize: 16, padding: 0 };

export const css = `
@import url("https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&display=swap");
#root { width: 100%; max-width: none; margin: 0; border: 0; }
.dash { min-height: 100vh; display: flex; background: #161a1d; color: #eee; font-family: Nunito, Arial, sans-serif; letter-spacing: 0; text-align: left; }
.dash button, .dash input, .dash select, .dash textarea { font-family: inherit; }
.side { width: 184px; flex-shrink: 0; background: #101315; padding: 18px 10px; display: flex; flex-direction: column; gap: 4px; }
.side b { color: #81b64c; font-size: 26px; padding: 0 10px 14px; }
.side button { background: none; border: 0; color: #ccc; font-size: 16px; font-weight: bold; text-align: left; padding: 11px 10px; border-radius: 6px; cursor: pointer; }
.side button { display: flex; align-items: center; gap: 12px; padding-top: 8px; padding-bottom: 8px; }
.side button:disabled svg { opacity: .4; }
.side button:hover:enabled { background: #23282c; color: white; }
.dash main { flex: 1; min-width: 0; padding: 24px; max-width: 1050px; margin: 0 auto; }
.dash h2, .dash h3 { color: #eee; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; }
.card { background: #22272b; border-radius: 10px; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.mini { display: grid; grid-template-columns: repeat(8, 1fr); border-radius: 4px; overflow: hidden; }
.mini div { aspect-ratio: 1; display: flex; }
.side { position: sticky; top: 0; height: 100vh; height: 100dvh; box-sizing: border-box; overflow-y: auto; }
.side > * { flex-shrink: 0; }
.side .home { padding: 0 6px 10px; }
.side .home img { width: 140px; }
.side button.on { background: #14274a; color: white; box-shadow: inset 3px 0 0 #2f7bff; }
.foot { margin-top: auto; display: flex; flex-direction: column; gap: 6px; }
.dash .me { display: flex; align-items: center; gap: 8px; padding: 8px; text-align: left; }
.tools { display: flex; justify-content: center; gap: 14px; border-top: 1px solid #2f3437; padding-top: 6px; }
.side .tools button { width: 44px; height: 44px; justify-content: center; padding: 0; }
.side .me b { padding: 0; color: white; font-size: 14px; white-space: normal; overflow: visible; overflow-wrap: anywhere; }
.side .tools .upgrade { width: auto; padding: 0 12px; font-size: 14px; border: 1px solid #2f7bff; color: #8fb8ff; }
.side .tools .upgrade:hover:enabled { background: #2f7bff; color: white; }
.side .tools .member { display: flex; align-items: center; justify-content: center; }
.notes { background: #22272b; border: 1px solid #333a3f; border-radius: 8px; padding: 12px; font-size: 14px; color: #aaa; }
.me > span:last-child { min-width: 0; }
.me b, .me small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; }
.me small { color: #81b64c; display: flex; align-items: center; gap: 4px; }
.me small img { margin: 0 !important; flex-shrink: 0; }
.go { border: 0; border-radius: 8px; padding: 14px; font-size: 17px; font-weight: bold; color: white; background: #81b64c; cursor: pointer; }
.dash button:disabled { opacity: 0.45; cursor: default; }
.resume { position: fixed; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom, 0px)); width: 250px; max-width: calc(100vw - 24px); background: #22272b; border: 1px solid #333a3f; border-radius: 10px; font-size: 14px; z-index: 6; }
.resume summary { padding: 10px 12px; cursor: pointer; font-weight: bold; }
.resume > div { max-height: 40vh; overflow-y: auto; padding: 0 12px; }
.resume .row { align-items: center; padding: 7px 0; }
.resume button { border: 0; border-radius: 6px; padding: 4px 9px; margin-left: 4px; cursor: pointer; color: white; background: #343a40; }
.row { display: flex; justify-content: space-between; gap: 10px; padding: 12px 0; border-top: 1px solid #333a3f; }
.row.game { align-items: center; flex-wrap: wrap; }
.thumb { width: 112px; flex-shrink: 0; }
.thumb > div { margin: 0 !important; }
.who { flex: 1; min-width: 140px; }
.mark { width: 22px; height: 22px; border-radius: 5px; display: grid; place-items: center; color: #ddd; font-size: 20px; font-weight: bold; line-height: 1; }
.mark.win { background: #5fa832; }
.mark.loss { background: #e0433d; }
.mark.draw { background: #6b737a; }
.actions { display: flex; gap: 6px; }
.actions button { border: 0; border-radius: 6px; padding: 8px 12px; background: #343a40; color: white; font-weight: bold; cursor: pointer; }
.actions button:hover:enabled { background: #454c54; }
@media (max-width: 700px) {
  .side { flex-wrap: nowrap !important; overflow-x: auto !important; }
  .side > button { flex: none; }
  .dash { flex-direction: column; }
  .side { position: static; height: auto; width: auto; flex-direction: row; flex-wrap: wrap; align-items: center; padding: 10px; overflow: visible; }
  .foot { position: fixed; left: 0; right: 0; bottom: 0; flex-direction: row-reverse; justify-content: space-between; align-items: center; padding: 6px 8px calc(6px + env(safe-area-inset-bottom, 0px)); background: #101315; z-index: 5; }
  .tools { border: 0; padding: 0; }
  .notes { position: absolute; left: 8px; bottom: 100%; }
  .dash main { padding: 14px 14px 100px; box-sizing: border-box; width: 100%; }
  .resume { bottom: calc(72px + env(safe-area-inset-bottom, 0px)); }
}
@media (min-width: 701px) and (max-width: 960px) {
  .side { width: 88px; padding: 12px 6px; }
  .side > button { flex-direction: column; gap: 3px; font-size: 11px; justify-content: center; }
  .side .home img { width: 70px; }
  .side .tools { flex-direction: column; align-items: center; }
  .side .me > span:last-child { display: none; }
}
`;

export function MiniBoard({ fen }) {
  return (
    <div className="mini">
      {new Chess(fen).board().flatMap((row, r) => row.map((piece, c) => (
        <div key={r * 8 + c} className="cg-wrap" style={{ background: wood((r + c) % 2 === 0) }}>
          <Square piece={piece} square="" index={-1} />
        </div>
      )))}
    </div>
  );
}

export function Menu({ profile, loggedIn, onSelect, onLogout }) {
  const [games, setGames] = useState([]);
  const [viewing, setViewing] = useState(null); // { mode, pgn, color } for a recent game
  const id = profile?.id;
  const [open, setOpen] = useState([]);
  const bot = loadBot();
  const botOpen = bot?.started && bot.history.length > 0 && !bot.over;

  useEffect(() => {
    if (!id) return;
    let active = true;
    supabase.from("games")
      .select("id, white, status, matchmaking, w:profiles!games_white_fkey(username), b:profiles!games_black_fkey(username)")
      .in("status", ["waiting", "active"])
      .or(`white.eq.${id},black.eq.${id}`)
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data, error }) => {
        if (error) console.error("Unfinished games:", error.message);
        else if (active) setOpen(data.filter(g => !(g.status === "waiting" && g.matchmaking)));
      });
    return () => { active = false; };
  }, [id]);

  async function cancel(gameId) {
    const { error } = await supabase.functions.invoke("chess", { body: { action: "cancel", gameId } });
    if (error) return console.error("Cancel game:", error.message);
    setOpen(list => list.filter(g => g.id !== gameId));
  }

  function resume(gameId) {
    window.history.pushState({ view: "online" }, "", "?game=" + gameId);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }

  useEffect(() => {
    if (!id) return;
    let active = true;
    supabase.from("games")
      .select("id, white, result, pgn, created_at, w:profiles!games_white_fkey(*), b:profiles!games_black_fkey(*)")
      .eq("status", "finished")
      .or(`white.eq.${id},black.eq.${id}`)
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data }) => active && setGames(data ?? []));
    return () => { active = false; };
  }, [id]);

  if (viewing) {
    const View = viewing.mode === "review" ? Review : Analysis;
    return <View pgn={viewing.pgn} color={viewing.color} onClose={() => setViewing(null)} />;
  }

  const play = loggedIn ? "online" : "bots";
  const daily = PUZZLES[Math.floor(Date.now() / 86400000) % PUZZLES.length];
  const sections = [
    ["Play online chess", loggedIn ? "Get a random opponent or invite a friend, from bullet to classical." : "Log in to play people. As a guest you can play Stockfish.", loggedIn ? "Find a game" : "Play the computer", play],
    ["Solve the daily puzzle", "A new checkmate every day, plus a practice set.", "Solve today's puzzle", "puzzles"],
    ["Join tournaments", "Tournaments are not available yet.", null, null],
    ["Analyse your games", loggedIn ? "Open a finished game to review it move by move." : "Log in to keep your games and review them.", "Open game history", loggedIn && "history"],
    ["Improve with the 1Chess Coach", "Coach comments on your game inside game review. Included with Chess Premium.", "See plans", "pricing"]
  ];

  return (
    <div className="dash">
      <style>{css}</style>
      <SideBar profile={profile} loggedIn={loggedIn} active="menu" onSelect={onSelect} onLogout={onLogout} />
      {(botOpen || (loggedIn && open.length > 0)) && (
        <details className="resume">
          <summary>Continue playing ({(loggedIn ? open.length : 0) + !!botOpen})</summary>
          <div>
            {loggedIn && open.map(g => (
              <div key={g.id} className="row">
                <span>{g.status === "waiting" ? "Friend invite"
                  : `vs ${(g.white === id ? g.b : g.w)?.username ?? "Unknown"}`}</span>
                <span>
                  <button onClick={() => resume(g.id)}>Open</button>
                  {g.status === "waiting" && g.white === id && <button aria-label="Cancel invite" onClick={() => cancel(g.id)}>✕</button>}
                </span>
              </div>
            ))}
            {botOpen && <div className="row"><span>Stockfish, {bot.elo}</span><button onClick={() => onSelect("bots")}>Open</button></div>}
          </div>
        </details>
      )}
      <main className="hp">
        <div className="hp-first">
        <section className="hp-hero">
          <div>
            <h1>Master Chess.<br />Your Way.</h1>
            <p>Play people or Stockfish, solve checkmates and review your games, all in one place.</p>
            <div className="hp-cta">
              <button className="hp-primary" onClick={() => onSelect(play)}>Play Chess</button>
              <button className="hp-secondary" onClick={() => document.getElementById("explore").scrollIntoView({ behavior: "smooth" })}>Explore</button>
            </div>
          </div>
          <button className="hp-board" onClick={() => onSelect("puzzles")}>
            <MiniBoard fen={daily.fen} />
            <span>Today's puzzle: {daily.fen.split(" ")[1] === "w" ? "White" : "Black"} to move</span>
          </button>
        </section>
        <PlatformStats puzzles={PUZZLE_COUNT.toLocaleString("en")} />
        </div>
        <section id="explore" className="hp-tiles">
          {sections.filter(([, , action]) => action).map(([title, text, action, to]) => (
            <button key={title} className="hp-tile" disabled={!to} onClick={() => onSelect(to)}>
              <h2>{title}</h2>
              <span>{text}</span>
              <b>{action}</b>
            </button>
          ))}
        </section>
        {loggedIn && (
          <div className="card" style={{ marginTop: 14 }}>
            <div className="hp-head"><h3>Recent games</h3><button onClick={() => onSelect("stats")}>Your stats</button></div>
            {!games.length && <div style={{ color: "#aaa" }}>No finished online games yet.</div>}
            {games.map(g => {
              const mine = g.white === id ? "White" : "Black";
              const outcome = g.result === "Draw" ? "Draw" : g.result?.startsWith(mine) ? "Win" : "Loss";
              const opponent = mine === "White" ? g.b : g.w;
              const color = mine === "White" ? "w" : "b";
              return (
                <div key={g.id} className="row game">
                  <div className="thumb">{g.pgn && <HistoryBoard pgn={g.pgn} flip={mine === "Black"} />}</div>
                  <span className="who">vs <Avatar profile={opponent} size={24} /> {opponent?.username ?? "Unknown"} <Flag code={opponent?.country} id={opponent?.id} /></span>
                  <span className={`mark ${outcome.toLowerCase()}`} role="img" aria-label={outcome} title={outcome}>{{ Win: "+", Loss: "−", Draw: "=" }[outcome]}</span>
                  <span style={{ color: "#aaa" }}>{new Date(g.created_at).toLocaleDateString()}</span>
                  <span className="actions">
                    <button disabled={!g.pgn} onClick={() => setViewing({ mode: "analyze", pgn: g.pgn, color })}>Analyze</button>
                    <button disabled={!g.pgn} onClick={() => setViewing({ mode: "review", pgn: g.pgn, color })}>Game review</button>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export function Records({ userId, view, onBack }) {
  const [games, setGames] = useState(null);
  const [error, setError] = useState("");
  const [player, setPlayer] = useState(null);
  const [review, setReview] = useState(null);

  useEffect(() => {
    let active = true;
    supabase.from("games")
      .select("id, white, status, result, pgn, created_at, w:profiles!games_white_fkey(*), b:profiles!games_black_fkey(*)")
      .in("status", ["finished", "active"])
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
    const outcome = g.status !== "finished" ? "Unfinished" : g.result === "Draw" ? "Draw" : g.result?.startsWith(mine) ? "Win" : "Loss";
    const opponent = mine === "White" ? g.b : g.w;
    return { id: g.id, pgn: g.pgn, outcome, opponent, mine, date: new Date(g.created_at).toLocaleDateString() };
  });
  const finished = rows.filter(r => r.outcome !== "Unfinished");

  // History also lists bot games; Stats stays online-only
  const bots = loadBotGames(userId).map(g => ({
    id: "bot-" + g.id, pgn: g.pgn, bot: g.elo, mine: g.color === "w" ? "White" : "Black", time: g.date,
    outcome: g.result === "*" ? "Unfinished" : g.result === "1/2-1/2" ? "Draw" : (g.result === "1-0") === (g.color === "w") ? "Win" : "Loss",
    date: new Date(g.date).toLocaleDateString()
  }));
  const times = new Map((games ?? []).map(g => [g.id, Date.parse(g.created_at)]));
  const all = [...rows.map(r => ({ ...r, time: times.get(r.id) })), ...bots].sort((a, b) => b.time - a.time);

  if (review) return <Review pgn={review.pgn} color={review.mine === "White" ? "w" : "b"} onClose={() => setReview(null)} />;

  return (
    <div style={page}>
      <div style={box}>
        <Logo onHome={onBack} />
        <button style={link} onClick={onBack}>Back to menu</button>
        <h2>{view === "stats" ? "Stats" : "Game history"}</h2>
        {error && <p style={{ color: "#f0c674" }}>Could not load games: {error}</p>}
        {!games && !error && <p>Loading...</p>}
        {games && !(view === "history" ? all : finished).length && <p>No finished games yet. Play a game to get started.</p>}
        {view === "stats" && finished.length > 0 && <Stats games={finished} />}
        {view === "history" && all.map(r => (
          <div key={r.id} style={{ ...item, cursor: "default" }}>
            {r.outcome} vs{" "}
            {r.opponent ? (
              <button onClick={() => setPlayer(r.opponent)}
                style={{ ...link, color: "white", fontSize: 18, display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Avatar profile={r.opponent} size={32} />
                {r.opponent.username}
                <Flag code={r.opponent.country} id={r.opponent.id} />
              </button>
            ) : r.bot ? `Stockfish, ${r.bot} ELO` : "Unknown"}
            <div style={{ color: "#aaa", fontSize: 14, marginTop: 4 }}>You played {r.mine}, started {r.date}</div>
            <HistoryBoard pgn={r.pgn} flip={r.mine === "Black"} />
            {r.pgn && r.outcome !== "Unfinished" && <button style={{ ...link, marginTop: 8 }} onClick={() => setReview(r)}>Review game</button>}
          </div>
        ))}
        {player && <PlayerProfile player={player} onClose={() => setPlayer(null)} />}
      </div>
    </div>
  );
}
