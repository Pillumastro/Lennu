import { useState, useEffect, useMemo } from "react";
import { Chess } from "chess.js";
import Square, { wood } from "./Square";

const size = "min(calc((100vw - 90px) / 8), 9vh, 70px)";
const btn = { background: "#343a40", color: "white", border: "none", padding: "10px 16px", borderRadius: 7, cursor: "pointer", fontSize: 16 };
const MARKS = { Best: "#81b64c", Fine: "#9aa5ad", Slip: "#e2c044", Mistake: "#e8893a", Blunder: "#e0554f" };

// White's chance of winning, from 0 to 1
const chance = e => e.mate != null ? (e.mate > 0 ? 1 : 0) : 1 / (1 + Math.exp(-e.cp / 250));
const text = e => e.mate != null ? (e.mate === 0 ? "#" : `M${Math.abs(e.mate)}`) : (e.cp > 0 ? "+" : "") + (e.cp / 100).toFixed(1);

// Analyses every position, one after another
function useAnalysis(fens) {
  const [evals, setEvals] = useState([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const worker = new Worker("/stockfish/stockfish-19-lite-single.js");
    const done = [];
    let last = { cp: 0 };
    const sign = () => (fens[done.length].split(" ")[1] === "w" ? 1 : -1);
    const save = result => { done.push(result); setEvals([...done]); next(); };
    function next() {
      if (done.length >= fens.length) return;
      const game = new Chess(fens[done.length]);
      if (game.isCheckmate()) return save({ mate: 0, cp: 0, win: game.turn() === "w" ? 0 : 1 });
      if (game.isDraw() || game.isStalemate()) return save({ cp: 0 });
      worker.postMessage("position fen " + fens[done.length]);
      worker.postMessage("go depth 12");
    }
    worker.onerror = () => setFailed(true);
    worker.onmessage = ({ data }) => {
      const line = String(data);
      if (line === "uciok") worker.postMessage("isready");
      else if (line === "readyok") next();
      else if (line.startsWith("info") && !/bound/.test(line)) {
        const m = line.match(/ score (cp|mate) (-?\d+)/);
        if (m) last = m[1] === "cp" ? { cp: m[2] * sign() } : { mate: m[2] * sign(), cp: 0 };
      } else if (line.startsWith("bestmove")) save({ ...last, best: line.split(" ")[1] });
    };
    worker.postMessage("uci");
    return () => worker.terminate();
  }, [fens]);
  return [evals, failed];
}

export default function Review({ pgn, color = "w", onClose }) {
  const { moves, fens } = useMemo(() => {
    const game = new Chess();
    game.loadPgn(pgn || "");
    const moves = game.history({ verbose: true });
    return { moves, fens: [new Chess().fen(), ...moves.map(m => m.after)] };
  }, [pgn]);
  const [evals, failed] = useAnalysis(fens);
  const [ply, setPly] = useState(0);
  const go = n => setPly(Math.max(0, Math.min(moves.length, n)));

  useEffect(() => {
    const onKey = e => e.key === "ArrowLeft" ? go(ply - 1) : e.key === "ArrowRight" && go(ply + 1);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const win = e => e.win ?? chance(e);
  const label = i => {
    const before = evals[i], after = evals[i + 1];
    if (!before || !after) return null;
    if (moves[i].lan === before.best) return "Best";
    const lost = (win(before) - win(after)) * (moves[i].color === "w" ? 1 : -1);
    return lost < 0.04 ? "Fine" : lost < 0.1 ? "Slip" : lost < 0.2 ? "Mistake" : "Blunder";
  };

  const current = evals[ply];
  const best = current?.best;
  const bestSan = best && new Chess(fens[ply]).move({ from: best.slice(0, 2), to: best.slice(2, 4), promotion: best[4] }).san;
  const played = moves[ply - 1];
  const white = current ? win(current) : 0.5;
  let cells = new Chess(fens[ply]).board().flatMap((row, r) =>
    row.map((piece, c) => ({ piece, square: "abcdefgh"[c] + (8 - r), light: (r + c) % 2 === 0 })));
  if (color === "b") cells.reverse();

  return (
    <div style={{ minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 16, textAlign: "center" }}>
      <button style={btn} onClick={onClose}>Close review</button>
      <h2 style={{ color: "white" }}>Game review</h2>
      <p style={{ color: "#aaa" }}>{failed ? "Stockfish could not load." : evals.length < fens.length ? `Analysing ${evals.length} of ${fens.length}...` : "Analysis complete"}</p>
      <div style={{ display: "flex", justifyContent: "center", gap: 8 }}>
        <div title={current ? text(current) : ""} style={{ width: 18, borderRadius: 4, overflow: "hidden", background: "#33373b", display: "flex", flexDirection: color === "w" ? "column-reverse" : "column" }}>
          <div style={{ height: `${white * 100}%`, background: "#f1ead8", transition: "height .3s" }} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(8, ${size})` }}>
          {cells.map(({ piece, square, light }) => {
            const hint = best && (best.slice(0, 2) === square || best.slice(2, 4) === square);
            return (
              <div key={square} className="cg-wrap" style={{ width: size, height: size, display: "flex", position: "relative", background: wood(light, played?.from === square || played?.to === square), boxShadow: hint ? "inset 0 0 0 4px #3fa7d6" : "none" }}>
                <Square piece={piece} square="" index={-1} />
              </div>
            );
          })}
        </div>
      </div>
      <p>
        {current ? `Eval ${text(current)}` : "Eval ..."}
        {bestSan && <span style={{ color: "#3fa7d6" }}> | Best move: {bestSan}</span>}
      </p>
      <p style={{ minHeight: 20, color: MARKS[label(ply - 1)] }}>{played && `${played.san} ${label(ply - 1) ?? ""}`}</p>
      <div style={{ display: "flex", justifyContent: "center", gap: 6 }}>
        {[["⏮", 0, "First"], ["◀", ply - 1, "Previous"], ["▶", ply + 1, "Next"], ["⏭", moves.length, "Last"]].map(([icon, n, name]) => (
          <button key={name} aria-label={name} style={btn} onClick={() => go(n)}>{icon}</button>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 4, maxWidth: 600, margin: "14px auto" }}>
        {moves.map((m, i) => (
          <button key={i} onClick={() => go(i + 1)} style={{ ...btn, padding: "5px 8px", fontSize: 14, color: MARKS[label(i)] ?? "white", outline: ply === i + 1 ? "2px solid #81b64c" : "none" }}>
            {m.color === "w" ? `${Math.floor(i / 2) + 1}. ` : ""}{m.san}
          </button>
        ))}
      </div>
    </div>
  );
}
