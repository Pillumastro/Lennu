import { useEffect, useState } from "react";
import { Chess } from "chess.js";
import Square, { wood, squareProps } from "./Square";
import PromotionPicker, { usePromotion, isPromotion } from "./PromotionPicker";
import { chance } from "./classify";
import ReviewGate from "./ReviewGate";
import { DAILY_REVIEWS } from "./reviewLimit";
import "./review.css";

const text = e => e.mate != null ? `${e.mate < 0 ? "-" : ""}M${Math.abs(e.mate)}` : (e.cp > 0 ? "+" : "") + (e.cp / 100).toFixed(1);

// Stockfish's three best moves for one position
function useLines(fen) {
  const [result, setResult] = useState({ fen: "", lines: [] });
  useEffect(() => {
    if (new Chess(fen).isGameOver()) return;
    const worker = new Worker("/stockfish/stockfish-19-lite-single.js");
    const sign = fen.split(" ")[1] === "w" ? 1 : -1;
    const lines = [];
    worker.onmessage = ({ data }) => {
      const line = String(data);
      if (line === "uciok") { worker.postMessage("setoption name MultiPV value 3"); worker.postMessage("isready"); }
      else if (line === "readyok") { worker.postMessage("position fen " + fen); worker.postMessage("go depth 14"); }
      else if (line.startsWith("info") && !/bound/.test(line)) {
        const m = line.match(/ multipv (\d+) .*?score (cp|mate) (-?\d+).* pv (\S+)/);
        if (!m) return;
        lines[m[1] - 1] = { [m[2]]: m[3] * sign, move: m[4] };
        setResult({ fen, lines: [...lines] });
      }
    };
    worker.postMessage("uci");
    return () => worker.terminate();
  }, [fen]);
  return result.fen === fen ? result.lines : [];
}

const toMove = lan => ({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] });

export default function Analysis(props) {
  return (
    <ReviewGate pgn={props.pgn} title="Analysis" onClose={props.onClose}>
      {left => <AnalysisScreen {...props} left={left} />}
    </ReviewGate>
  );
}

function AnalysisScreen({ pgn, color = "w", onClose, left }) {
  const [original] = useState(() => {
    const game = new Chess();
    game.loadPgn(pgn || "");
    return game.history({ verbose: true });
  });
  const [line, setLine] = useState(original); // the game, or your own variation
  const [ply, setPly] = useState(original.length);
  const [selected, setSelected] = useState(null);
  const fen = ply ? line[ply - 1].after : line[0]?.before ?? new Chess().fen();
  const game = new Chess(fen);
  const lines = useLines(fen);
  const top = lines[0];
  const flip = color === "b";
  const targets = selected ? game.moves({ square: selected, verbose: true }).map(m => m.to) : [];
  const [promotion, askPromotion, cancelPromotion] = usePromotion(fen);
  const go = n => { setSelected(null); setPly(Math.max(0, Math.min(line.length, n))); };

  function play(move) {
    const next = new Chess(fen).move(move);
    setLine([...line.slice(0, ply), next]);
    setPly(ply + 1);
    setSelected(null);
    cancelPromotion();
  }
  function click(square) {
    if (promotion) return;
    if (isPromotion(game, selected, square)) { askPromotion(selected, square); setSelected(null); }
    else if (targets.includes(square)) play({ from: selected, to: square });
    else setSelected(game.get(square)?.color === game.turn() ? square : null);
  }

  useEffect(() => {
    const onKey = e => {
      const n = { ArrowLeft: ply - 1, ArrowRight: ply + 1, Home: 0, End: line.length }[e.key];
      if (n !== undefined) { e.preventDefault(); go(n); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const cells = game.board().flatMap((row, r) =>
    row.map((piece, c) => ({ piece, square: "abcdefgh"[c] + (8 - r), light: (r + c) % 2 === 0 })));
  if (flip) cells.reverse();
  const last = line[ply - 1];
  const changed = line.length !== original.length || line.some((m, i) => m.after !== original[i].after);

  return (
    <div className="rv">
      <header>
        <h2>Analysis</h2>
        {left != null && <span className="rv-left">{left} of {DAILY_REVIEWS} free reviews left today</span>}
        <button onClick={onClose}>Close analysis</button>
      </header>
      <main>
        <section className="rv-play">
          <div className="rv-row">
            <div className={`rv-bar${flip ? " flip" : ""}`} role="img" aria-label="Evaluation">
              <div style={{ height: `${(top ? chance(top) : 0.5) * 100}%` }} />
            </div>
            <div className="rv-board">
              {cells.map(({ piece, square, light }, i) => (
                <div key={square} className="cg-wrap rv-square" {...squareProps(square, click, piece?.color === game.turn())}
                  style={{ touchAction: "none", background: wood(light, square === selected || square === promotion?.from || square === promotion?.to || square === last?.from || square === last?.to) }}>
                  <Square piece={piece} square={square} index={i} light={light} dot={targets.includes(square)} />
                </div>
              ))}
              {promotion && <PromotionPicker chess={game} move={promotion} flipped={flip} onCancel={cancelPromotion}
                onPick={p => play({ from: promotion.from, to: promotion.to, promotion: p })} />}
            </div>
          </div>
        </section>
        <aside>
          <p className="rv-status">{game.isGameOver() ? "The game is over." : "Move any piece to try your own ideas. Best moves:"}</p>
          <div className="rv-better">
            {lines.map((o, i) => (
              <button key={i} onClick={() => play(toMove(o.move))}>
                <span>{new Chess(fen).move(toMove(o.move)).san}</span><span>{text(o)}</span>
              </button>
            ))}
          </div>
          <p>{line.slice(0, ply).map((m, i) => `${i % 2 ? "" : `${i / 2 + 1}. `}${m.san}`).join(" ")}</p>
          <div className="rv-nav">
            {[["⏮", 0, "First"], ["◀", ply - 1, "Previous"], ["▶", ply + 1, "Next"], ["⏭", line.length, "Last"]].map(([icon, n, name]) => (
              <button key={name} aria-label={name} onClick={() => go(n)}>{icon}&#xFE0E;</button>
            ))}
          </div>
          {changed && <button onClick={() => { setLine(original); setPly(original.length); setSelected(null); }}>Back to the game</button>}
        </aside>
      </main>
    </div>
  );
}
