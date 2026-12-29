import { Chess } from "chess.js";
import Avatar from "./Avatar";
import "./stats.css";

const percent = (n, total) => (total ? Math.round(100 * n / total) : 0);
const tally = games => ["Win", "Draw", "Loss"].map(o => games.filter(g => g.outcome === o).length);

function Bar({ games }) {
  const [wins, draws, losses] = tally(games);
  return (
    <div className="st-bar" role="img" aria-label={`${wins} wins, ${draws} draws, ${losses} losses`}>
      {wins > 0 && <div className="st-win" style={{ flex: wins }} />}
      {draws > 0 && <div className="st-draw" style={{ flex: draws }} />}
      {losses > 0 && <div className="st-loss" style={{ flex: losses }} />}
    </div>
  );
}

function streaks(games) {
  let best = 0, run = 0;
  for (const g of games) {
    run = g.outcome === "Win" ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const first = games[0].outcome;
  const end = games.findIndex(g => g.outcome !== first);
  return { best, current: end === -1 ? games.length : end, type: first };
}

function fastestWin(games) {
  const lengths = games.filter(g => g.outcome === "Win" && g.pgn).map(g => {
    try {
      const chess = new Chess();
      chess.loadPgn(g.pgn);
      return Math.ceil(chess.history().length / 2);
    } catch {
      return 0;
    }
  }).filter(n => n > 0);
  return lengths.length ? Math.min(...lengths) : null;
}

function rivals(games) {
  const map = new Map();
  for (const g of games) {
    if (!g.opponent) continue;
    const r = map.get(g.opponent.id) ?? { opponent: g.opponent, games: [] };
    r.games.push(g);
    map.set(g.opponent.id, r);
  }
  return [...map.values()].sort((a, b) => b.games.length - a.games.length).slice(0, 3);
}

// Line that goes up with a win, down with a loss and stays level with a draw
function Momentum({ games }) {
  let score = 0;
  const points = [0, ...[...games].reverse().map(g => (score += g.outcome === "Win" ? 1 : g.outcome === "Loss" ? -1 : 0))];
  const max = Math.max(1, ...points.map(Math.abs));
  const xy = points.map((v, i) => [10 + (i * 500) / (points.length - 1), 60 - (v / max) * 48]);
  const line = xy.map(p => p.join(",")).join(" ");
  const [x, y] = xy[xy.length - 1];
  return (
    <svg className="st-graph" viewBox="0 0 520 120" role="img" aria-label={`Wins minus losses: ${score}`}>
      <line x1="10" y1="60" x2="510" y2="60" stroke="#3a3f45" strokeDasharray="4 5" />
      <polygon points={`10,60 ${line} ${x},60`} fill="#81b64c" opacity="0.14" />
      <polyline points={line} fill="none" stroke="#81b64c" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x} cy={y} r="5" fill="#fff" />
    </svg>
  );
}

// games: finished games, newest first
export default function Stats({ games }) {
  const [wins, draws, losses] = tally(games);
  const streak = streaks(games);
  const fastest = fastestWin(games);
  const top = rivals(games);
  const word = { Win: ["win", "wins"], Draw: ["draw", "draws"], Loss: ["loss", "losses"] }[streak.type][streak.current === 1 ? 0 : 1];
  return (
    <div className="st">
      <div className="st-card">
        <div className="st-top">
          <div><b>{percent(wins, games.length)}%</b><span>Win rate</span></div>
          <div className="st-total"><b>{games.length}</b><span>Games played</span></div>
        </div>
        <Bar games={games} />
      </div>

      <div className="st-tiles">
        {[["Wins", wins, "st-win"], ["Draws", draws, "st-draw"], ["Losses", losses, "st-loss"]].map(([label, value, color]) =>
          <div key={label} className="st-card"><b>{value}</b>{label}<i className={color} /></div>)}
      </div>

      <div className="st-card">
        <h3>Momentum (wins minus losses)</h3>
        <Momentum games={games} />
      </div>

      <div className="st-tiles">
        <div className="st-card"><b>{streak.current}</b>Current streak: {word}</div>
        <div className="st-card"><b>{streak.best}</b>Best win streak</div>
        <div className="st-card"><b>{fastest ?? "–"}</b>Fastest win (moves)</div>
      </div>

      {top.length > 0 && (
        <div className="st-card">
          <h3>Your rivals</h3>
          {top.map(({ opponent, games: list }) => {
            const [w, d, l] = tally(list);
            return (
              <div key={opponent.id} className="st-rival">
                <Avatar profile={opponent} size={32} />
                <div>
                  <div className="st-name"><span>{opponent.username}</span><span>{w}W {d}D {l}L</span></div>
                  <Bar games={list} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="st-card">
        <h3>Win rate by color</h3>
        {["White", "Black"].map(color => {
          const list = games.filter(g => g.mine === color);
          return (
            <div key={color} className="st-row">
              <span>{color}</span>
              <Bar games={list} />
              <span>{list.length ? `${percent(tally(list)[0], list.length)}% of ${list.length}` : "No games"}</span>
            </div>
          );
        })}
      </div>

      <div className="st-card">
        <h3>Recent results, newest first</h3>
        <div className="st-form">
          {games.slice(0, 10).map(g =>
            <span key={g.id} title={`${g.outcome}, ${g.date}`} className={"st-" + g.outcome.toLowerCase()}>{g.outcome[0]}</span>)}
        </div>
      </div>

      <p className="st-note">Online games only</p>
    </div>
  );
}
