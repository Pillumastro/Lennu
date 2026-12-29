import { useState } from "react";
import { Chess } from "chess.js";
import GameShell from "./GameShell";
import HistoryBoard from "./HistoryBoard";
import Avatar from "./Avatar";
import Flag from "./Flag";
import "./history.css";

const FILTERS = [["All", "All"], ["Win", "Wins"], ["Loss", "Losses"], ["Draw", "Draws"], ["Unfinished", "Unfinished"]];

function moveCount(pgn) {
  const game = new Chess();
  try { game.loadPgn(pgn || ""); } catch { return 0; }
  return Math.ceil(game.history().length / 2);
}

export default function History({ games, loading, error, profile, onSelect, onPlayer, onReview, onAnalyse }) {
  const [filter, setFilter] = useState("All");
  const [limit, setLimit] = useState(20);
  const count = f => f === "All" ? games.length : games.filter(g => g.outcome === f).length;
  const list = filter === "All" ? games : games.filter(g => g.outcome === filter);

  return (
    <GameShell profile={profile} loggedIn active="history" onSelect={onSelect}>
      <div className="gh">
        <h1>Game history</h1>
        <div className="gh-tabs">
          {FILTERS.filter(([id]) => id !== "Unfinished" || count(id)).map(([id, label]) => (
            <button key={id} aria-pressed={filter === id} onClick={() => { setFilter(id); setLimit(20); }}>{label} <span>{count(id)}</span></button>
          ))}
        </div>
        {error && <p role="alert">Could not load online games: {error}</p>}
        {loading && <p>Loading games…</p>}
        {!loading && !list.length && <p>No games here yet.</p>}
        {list.slice(0, limit).map(g => {
          const moves = moveCount(g.pgn);
          return (
            <article key={g.id} className={`gh-game ${g.outcome.toLowerCase()}`}>
              <div className="gh-board"><HistoryBoard pgn={g.pgn} flip={g.mine === "Black"} /></div>
              <div className="gh-info">
                <b className="gh-result">{g.outcome}</b>
                {g.opponent ? (
                  <button className="gh-opponent" onClick={() => onPlayer(g.opponent)}>
                    <Avatar profile={g.opponent} size={28} />{g.opponent.username}<Flag code={g.opponent.country} id={g.opponent.id} />
                  </button>
                ) : <span className="gh-opponent">{g.bot ? `Stockfish (${g.bot})` : "Unknown"}</span>}
                <small>{g.mine} pieces · {moves} {moves === 1 ? "move" : "moves"} · {g.date}</small>
              </div>
              {g.pgn && g.outcome !== "Unfinished" && (
                <div className="gh-actions">
                  <button className="gh-main" onClick={() => onReview(g)}>Review</button>
                  <button onClick={() => onAnalyse(g)}>Analyse</button>
                </div>
              )}
            </article>
          );
        })}
        {list.length > limit && <button className="gh-more" onClick={() => setLimit(limit + 20)}>Show more</button>}
      </div>
    </GameShell>
  );
}
