import { useState, useEffect, useMemo, useRef } from "react";
import { Chess } from "chess.js";
import Square, { wood } from "./Square";
import { playMove } from "./sounds";
import { explainLine, ideaFor } from "./explain";
import { usePlan, openPricing } from "./plan";
import "./openings.css";

const DEPTH = 14;
const score = e => e.mate != null ? `M${Math.abs(e.mate)}` : (e.cp > 0 ? "+" : "") + (e.cp / 100).toFixed(1);
const pawns = e => e.mate != null ? Math.sign(e.mate) * 100 : e.cp / 100; // from White's side

function verdict(e) {
  const v = pawns(e);
  if (Math.abs(v) < 0.35) return "The position is about equal.";
  const who = v > 0 ? "White" : "Black";
  return `${who} ${Math.abs(v) < 0.9 ? "is slightly better" : Math.abs(v) < 2 ? "is clearly better" : "is winning"}.`;
}

// Stockfish looks at each position in turn, only once "Explain" is pressed
function useEngine(fens, on) {
  const [evals, setEvals] = useState([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!on) return;
    const worker = new Worker("/stockfish/stockfish-19-lite-single.js");
    const done = [];
    let found = {};
    const next = () => {
      if (done.length >= fens.length) return;
      if (new Chess(fens[done.length]).isGameOver()) {
        const game = new Chess(fens[done.length]);
        done.push(game.isCheckmate() ? { mate: game.turn() === "w" ? -0.1 : 0.1, over: true } : { cp: 0, over: true });
        setEvals([...done]);
        return next();
      }
      worker.postMessage("position fen " + fens[done.length]);
      worker.postMessage("go depth " + DEPTH);
    };
    worker.onerror = () => setFailed(true);
    worker.onmessage = ({ data }) => {
      const line = String(data);
      if (line === "uciok") worker.postMessage("isready");
      else if (line === "readyok") next();
      else if (line.startsWith("info") && !/bound/.test(line)) {
        const m = line.match(/ score (cp|mate) (-?\d+).* pv (.+)/);
        if (!m) return;
        const value = m[2] * (fens[done.length].split(" ")[1] === "w" ? 1 : -1);
        found = { ...(m[1] === "cp" ? { cp: value } : { mate: value }), pv: m[3].split(" ") };
      } else if (line.startsWith("bestmove")) {
        done.push(found);
        found = {};
        setEvals([...done]);
        next();
      }
    };
    worker.postMessage("uci");
    return () => worker.terminate();
  }, [fens, on]);
  return [evals, failed];
}

// The engine's moves written the normal way (Nf3 rather than g1f3)
function toSan(fen, pv, count) {
  const game = new Chess(fen), out = [];
  for (const uci of pv.slice(0, count)) {
    try { out.push(game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san); } catch { break; }
  }
  return out;
}

export default function OpeningExplorer({ name, line, names }) {
  const steps = useMemo(() => explainLine(line, names), [line, names]);
  const fens = useMemo(() => [new Chess().fen(), ...steps.map(s => s.fen)], [steps]);
  const [ply, setPly] = useState(steps.length);
  const [explaining, setExplaining] = useState(false);
  const [evals, failed] = useEngine(fens, explaining);
  const panel = useRef(null);
  const plan = usePlan();
  const [locked, setLocked] = useState(false);

  const go = n => {
    const to = Math.max(0, Math.min(steps.length, n));
    if (to === ply) return;
    setPly(to);
    if (to) playMove(steps[to - 1].move, new Chess(fens[to]));
  };
  useEffect(() => { panel.current?.focus({ preventScroll: true }); }, []);
  const onKey = e => {
    const n = { ArrowLeft: ply - 1, ArrowRight: ply + 1, Home: 0, End: steps.length }[e.key];
    if (n !== undefined) { e.preventDefault(); go(n); }
  };

  const step = steps[ply - 1];
  const before = evals[ply - 1], after = evals[ply];
  // Only speak up when the engine would clearly have preferred something else
  let preferred;
  if (step && before?.pv && after) {
    const lost = (pawns(before) - pawns(after)) * (step.move.color === "w" ? 1 : -1);
    const [best] = toSan(fens[ply - 1], before.pv, 1);
    if (lost >= 0.4 && best && best !== step.move.san) preferred = `Stockfish would rather play ${best}. ${step.move.san} gives up about ${Math.min(lost, 10).toFixed(1)} pawns by its count.`;
  }
  const idea = ideaFor(name);
  const last = evals[steps.length];

  return (
    <div className="ox" ref={panel} tabIndex={-1} onKeyDown={onKey}>
      <div className="ox-board">
        {new Chess(fens[ply]).board().flatMap((row, r) => row.map((piece, c) => {
          const square = "abcdefgh"[c] + (8 - r);
          return (
            <div key={square} className="cg-wrap" style={{ background: wood((r + c) % 2 === 0, step && (step.move.from === square || step.move.to === square)) }}>
              <Square piece={piece} square={square} index={r * 8 + c} light={(r + c) % 2 === 0} />
            </div>
          );
        }))}
      </div>

      <div className="ox-nav">
        <button onClick={() => go(0)} disabled={!ply} aria-label="Start">⏮</button>
        <button onClick={() => go(ply - 1)} disabled={!ply} aria-label="Previous move">◀</button>
        <button onClick={() => go(ply + 1)} disabled={ply === steps.length} aria-label="Next move">▶</button>
        <button onClick={() => go(steps.length)} disabled={ply === steps.length} aria-label="End">⏭</button>
      </div>

      <div className="ox-moves">
        {steps.map((s, i) => <button key={i} className={ply === i + 1 ? "on" : ""} onClick={() => go(i + 1)}>{s.label}</button>)}
      </div>

      {!explaining && <button className="ox-explain" disabled={!plan} onClick={() => {
        if (plan === "free") return setLocked(true);
        setExplaining(true);
        setPly(0);
      }}>Explain this opening{plan === "free" && <span>Plus</span>}</button>}

      {locked && (
        <div className="ox-card" role="status">
          <p>Explanations are part of Chess Plus and Chess Premium. The openings and their moves stay free.</p>
          <button className="ox-plans" onClick={openPricing}>See plans</button>
        </div>
      )}

      {explaining && (
        <div className="ox-card" aria-live="polite">
          {!step && <>
            <h4>{name}</h4>
            {idea && <p>{idea}</p>}
            <p>Press ▶ to go through the {steps.length} book {steps.length === 1 ? "move" : "moves"} one at a time.</p>
          </>}
          {step && <>
            <h4>{step.label} <span>{step.side}</span>{after && !after.over && <b title="Stockfish evaluation. Plus favours White, minus favours Black.">{score(after)}</b>}</h4>
            {step.named && <p className="ox-named">This reaches the {step.named[1]} ({step.named[0]}).</p>}
            <ul>{step.notes.map(n => <li key={n}>{n}</li>)}</ul>
            {preferred && <p className="ox-warn">{preferred}</p>}
          </>}
          {ply === steps.length && last && !last.over && <p className="ox-end">
            <strong>Where the book line ends:</strong> {verdict(last)} Stockfish suggests continuing {toSan(fens[ply], last.pv ?? [], 4).join(" ")}.
          </p>}
          {failed ? <p className="ox-warn">Stockfish could not start, so there are no evaluations. Reload the page to try again.</p>
            : evals.length < fens.length && <p className="ox-wait">Stockfish is analysing… {evals.length}/{fens.length}</p>}
          <div className="ox-next">
            <button onClick={() => go(ply + 1)} disabled={ply === steps.length}>Next move</button>
            {ply === steps.length && <button onClick={() => go(0)}>Start again</button>}
          </div>
        </div>
      )}
    </div>
  );
}
