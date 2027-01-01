import { OpeningName } from "./Openings";
import { useState, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Chess } from "chess.js";
import Square, { wood, lastSide } from "./Square";
import { KINDS, chance, classify, exchange } from "./classify";
import { playMove, soundOn, setSound } from "./sounds";
import { getSpeed } from "./slide";
import { getPref } from "./prefs";
import { DAILY_REVIEWS } from "./reviewLimit";
import ReviewGate from "./ReviewGate";
import Coach from "./Coach";
import { comment } from "./commentary";
import { useTyped, Part } from "./Typed";
import "./review.css";
import MoveEffect from "./MoveEffect";

const text = e => e.mate != null ? (e.mate === 0 ? "#" : `M${Math.abs(e.mate)}`) : (e.cp > 0 ? "+" : "") + (e.cp / 100).toFixed(1);

// Finished analyses, so reopening a game is instant until the page is refreshed
const cache = new Map();

const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen" };

// Why the move was bad, from the positions and Stockfish's results around it
function why(move, before, after) {
  const white = move.color === "w", sign = white ? 1 : -1;
  const me = white ? "White" : "Black", them = white ? "Black" : "White";
  // The piece this move wins, if the capture really gains material
  const wins = (fen, lan) => {
    if (!lan || lan === "(none)") return null;
    const game = new Chess(fen), square = lan.slice(2, 4), target = game.get(square);
    return target && exchange(game, square) > 0 ? { name: NAMES[target.type], square } : null;
  };
  const toSan = (fen, lan) => lan && lan !== "(none)" ? new Chess(fen).move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] }).san : null;
  const reply = toSan(move.after, after.best), better = toSan(move.before, before.best);
  const lost = wins(move.after, after.best), missed = wins(move.before, before.best);
  const reason = after.mate * sign < 0 ? `${move.san} lets ${them} force checkmate.`
    : before.mate * sign > 0 ? `${me} had a forced checkmate, and ${move.san} misses it.`
    : lost ? `${move.san} lets ${them} play ${reply} and win the ${lost.name} on ${lost.square}.`
    : missed && before.best !== move.lan ? `${me} missed ${better}, which wins the ${missed.name} on ${missed.square}.`
    : `${move.san} makes ${me}’s position weaker.`;
  return [reason, better && `• Better was ${better}`, reply && `• ${them}’s best reply is ${reply}`].filter(Boolean).join("\n");
}

// Analyses several positions at once, one Stockfish per spare processor core
function useAnalysis(fens) {
  const [evals, setEvals] = useState([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const key = fens.join("|");
    if (cache.has(key)) return setEvals(cache.get(key));
    const results = new Array(fens.length);
    let taken = 0, finished = 0;
    setEvals([]);

    function store(index, result) {
      results[index] = result;
      if (++finished === fens.length) cache.set(key, results);
      setEvals([...results]);
    }

    function start() {
      const worker = new Worker("/stockfish/stockfish-19-lite-single.js");
      let lines = [], index;
      const sign = () => (fens[index].split(" ")[1] === "w" ? 1 : -1);
      // Takes the earliest position nobody is working on yet
      function next() {
        while (taken < fens.length) {
          index = taken++;
          const game = new Chess(fens[index]);
          if (game.isCheckmate()) store(index, { mate: 0, cp: 0, win: game.turn() === "w" ? 0 : 1 });
          else if (game.isDraw() || game.isStalemate()) store(index, { cp: 0 });
          else {
            lines = [];
            worker.postMessage("position fen " + fens[index]);
            worker.postMessage("go depth 12");
            return;
          }
        }
        worker.terminate();
      }
      worker.onerror = () => setFailed(true);
      worker.onmessage = ({ data }) => {
        const line = String(data);
        if (line === "uciok") { worker.postMessage("setoption name MultiPV value 3"); worker.postMessage("isready"); }
        else if (line === "readyok") next();
        else if (line.startsWith("info") && !/bound/.test(line)) {
          const m = line.match(/ score (cp|mate) (-?\d+)/);
          const pv = line.match(/ pv (.+)/)?.[1].trim().split(" ") ?? [];
          const move = pv[0];
          if (m) lines[(line.match(/ multipv (\d+)/)?.[1] ?? 1) - 1] = m[1] === "cp" ? { cp: m[2] * sign(), move, pv } : { mate: m[2] * sign(), cp: 0, move, pv };
        } else if (line.startsWith("bestmove")) {
          store(index, { ...lines[0], second: lines[1], top: lines, best: line.split(" ")[1] });
          next();
        }
      };
      worker.postMessage("uci");
      return worker;
    }

    // One core is left free for the page itself; at most 4 to go easy on memory
    const count = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1, fens.length));
    const workers = Array.from({ length: count }, start);
    return () => workers.forEach(w => w.terminate());
  }, [fens]);
  return [evals, failed];
}

const centre = (sq, flip) => {
  const x = sq.charCodeAt(0) - 97, y = 8 - sq[1];
  return flip ? [7.5 - x, 7.5 - y] : [x + 0.5, y + 0.5];
};

export function Arrow({ move, flip }) {
  const [x1, y1] = centre(move.slice(0, 2), flip), [x2, y2] = centre(move.slice(2, 4), flip);
  const dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1);
  // Knight moves bend, long leg first
  const [cx, cy] = dx * dy === 2 ? (dx > dy ? [x2, y1] : [x1, y2]) : [x1, y1];
  const angle = Math.atan2(y2 - cy, x2 - cx);
  const bx = x2 - 0.42 * Math.cos(angle), by = y2 - 0.42 * Math.sin(angle);
  const sx = -0.27 * Math.sin(angle), sy = 0.27 * Math.cos(angle);
  return (
    <svg className="rv-arrow" viewBox="0 0 8 8" aria-hidden="true">
      <path d={`M${x1} ${y1} L${cx} ${cy} L${bx} ${by}`} />
      <polygon points={`${bx + sx},${by + sy} ${x2},${y2} ${bx - sx},${by - sy}`} />
    </svg>
  );
}

// Symbols drawn as shapes so they stay bold and sharp at any size, on a 20x20 grid
const bang = x => <g key={x}><path d={`M${x} 4.6V11.4`} /><path d={`M${x} 15.4v.01`} /></g>;
const query = x => <g key={x}><path d={`M${x - 2.6} 6.8C${x - 2.4} 3.6 ${x + 2.8} 3.6 ${x + 2.8} 7C${x + 2.8} 9.2 ${x} 9.2 ${x} 11.8`} /><path d={`M${x} 15.4v.01`} /></g>;
const tick = <path d="M5 10.4l3.4 3.4L15 6.8" />;
const SYMBOLS = {
  Book: <path className="solid" d="M9.3 6.2C7.7 4.8 5.6 4.5 3.5 5v9.6c2.1-.5 4.2-.2 5.8 1zM10.7 6.2c1.6-1.4 3.7-1.7 5.8-1.2v9.6c-2.1-.5-4.2-.2-5.8 1z" />,
  Brilliant: [bang(7.3), bang(12.7)], Great: bang(10),
  Best: <path className="solid" d="M10 3.2l2 4.4 4.8.5-3.6 3.2 1 4.8L10 13.6l-4.2 2.5 1-4.8-3.6-3.2 4.8-.5z" />,
  Excellent: tick, Good: tick, Inaccuracy: [query(7.6), bang(14.4)], Mistake: query(10), Blunder: [query(6), query(14)]
};

const special = kind => kind === "Great" || kind === "Brilliant";

const Badge = ({ kind }) => (
  <span className="rv-badge" title={kind} style={{ background: KINDS[kind][1] }}>
    <svg viewBox="0 0 20 20" aria-hidden="true">{SYMBOLS[kind]}</svg>
  </span>
);

// How many moves from the start are known opening theory
function useBookLength(moves) {
  const [length, setLength] = useState(0);
  useEffect(() => {
    let active = true;
    fetch("/openings.json").then(r => r.json()).then(data => {
      const lines = new Set(), positions = new Set();
      for (const [, , line, position] of data) {
        positions.add(position);
        const parts = line.split(" ");
        parts.forEach((_, i) => lines.add(parts.slice(0, i + 1).join(" ")));
      }
      let n = 0;
      while (n < moves.length && (lines.has(moves.slice(0, n + 1).map(m => m.san).join(" "))
        || positions.has(moves[n].after.split(" ").slice(0, 4).join(" ")))) n++;
      if (active) setLength(n);
    }).catch(e => console.error("Opening book:", e));
    return () => { active = false; };
  }, [moves]);
  return length;
}

export default function Review(props) {
  return (
    <ReviewGate pgn={props.pgn} title="Game review" onClose={props.onClose}>
      {left => <ReviewScreen {...props} left={left} />}
    </ReviewGate>
  );
}

function ReviewScreen({ pgn, color = "w", onClose, left, coach = true }) {
  const { moves, fens, ended } = useMemo(() => {
    const game = new Chess();
    game.loadPgn(pgn || "");
    const moves = game.history({ verbose: true });
    const result = game.getHeaders().Result;
    return { moves, fens: [moves[0]?.before ?? game.fen(), ...moves.map(m => m.after)], ended: !!result && result !== "*" };
  }, [pgn]);
  const [evals, failed] = useAnalysis(fens);
  const analysed = evals.filter(Boolean).length;
  const [ply, setPly] = useState(0);
  const [better, setBetter] = useState(false); // show the position before, with the better move
  const [listed, setListed] = useState(false); // show the list of better moves
  const [choice, setChoice] = useState(null); // the move picked from that list
  const [arrows, setArrows] = useState(() => getPref("bestArrow"));
  const [sound, setOn] = useState(soundOn);
  const board = useRef(null), list = useRef(null), previous = useRef(0);
  const stepped = useRef(0), fast = useRef(false); // for holding down an arrow key
  const go = n => { setBetter(false); setListed(false); setChoice(null); setPly(Math.max(0, Math.min(moves.length, n))); };

  useEffect(() => {
    const onKey = e => {
      const n = { ArrowLeft: ply - 1, ArrowRight: ply + 1, Home: 0, End: moves.length }[e.key];
      if (n === undefined) return;
      e.preventDefault();
      // A held key repeats faster than the board can usefully show
      if (e.repeat && Date.now() - stepped.current < 90) return;
      stepped.current = Date.now();
      fast.current = e.repeat;
      go(n);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Slide the piece and play its sound whenever the selected move changes
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = ply;
    if (from === ply) return;
    const skip = fast.current;
    fast.current = false;
    const forward = ply > from, move = moves[forward ? ply - 1 : from - 1];
    // Going back one move plays the sound of the move being taken back
    const sounded = forward ? ply : from - ply === 1 ? from : ply;
    if (sounded && !skip) playMove(moves[sounded - 1], new Chess(fens[sounded]), ended && sounded === moves.length);
    if (skip || Math.abs(ply - from) !== 1 || !getSpeed()) return;
    // Great and brilliant moves have their own leap (MoveEffect)
    if (forward && special(kinds[ply - 1])) return;
    const at = sq => board.current.querySelector(`[data-at="${sq}"]`);
    const start = at(forward ? move.from : move.to), end = at(forward ? move.to : move.from);
    const a = start.getBoundingClientRect(), b = end.getBoundingClientRect();
    const piece = end.querySelector("piece");
    if (!piece) return;
    piece.style.position = "relative";
    // zIndex keeps the sliding piece above the squares it passes over
    piece.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)`, zIndex: 20 }, { transform: "none", zIndex: 20 }], { duration: getSpeed(), easing: "ease-in-out" });
  }, [ply]);

  useEffect(() => {
    const box = list.current, row = box.querySelector("[aria-current]");
    if (!row) box.scrollTop = 0;
    else box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2;
  }, [ply]);

  const book = useBookLength(moves);
  // Slow to work out, so only redone when the analysis changes, not on every step
  const kinds = useMemo(() => moves.map((m, i) => i < book ? "Book" : classify(m, evals[i], evals[i + 1])), [moves, evals, book]);
  const played = moves[ply - 1], kind = kinds[ply - 1];
  const bad = ["Inaccuracy", "Mistake", "Blunder"].includes(kind);
  const options = bad ? (evals[ply - 1]?.top ?? []).filter(o => o.move && o.move !== played.lan) : [];
  const picked = options[choice];
  const canImprove = !bad && played && kind !== "Book" && evals[ply - 1] && played.lan !== evals[ply - 1].best;
  const comparing = (better && canImprove) || !!picked;
  const shown = comparing ? ply - 1 : ply;
  const current = evals[shown];
  const toSan = (i, lan) => new Chess(fens[i]).move({ from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] }).san;
  const san = i => evals[i]?.best && evals[i].best !== "(none)" ? toSan(i, evals[i].best) : null;
  const best = picked ? picked.move : san(shown) && current.best;
  // Score of a suggested move, from White's side
  const score = o => (o.mate < 0 ? "-" : "") + text(o);
  const white = current ? chance(current) : 0.5;
  const explanation = listed && !picked && options.length > 0 && evals[ply] ? why(played, evals[ply - 1], evals[ply]) : "";
  const typed = useTyped(explanation);
  const said = useMemo(() => !played ? ""
    : comment(played, ply, kind, color, bad && evals[ply - 1] && evals[ply] ? why(played, evals[ply - 1], evals[ply]) : ""), [played, ply, kind, color, evals]);
  const flip = color === "b";
  const cells = new Chess(fens[shown]).board().flatMap((row, r) =>
    row.map((piece, c) => ({ piece, square: "abcdefgh"[c] + (8 - r), light: (r + c) % 2 === 0 })));
  if (flip) cells.reverse();
  const side = c => <div className="rv-side"><i className={c} />{c === "w" ? "White" : "Black"}</div>;
  const move = i => moves[i] ? (
    <button className={`rv-move${["Brilliant", "Inaccuracy", "Mistake", "Blunder"].includes(kinds[i]) ? ` ${kinds[i].toLowerCase()}` : ""}`} aria-current={ply === i + 1 || undefined} onClick={() => go(i + 1)}>
      {moves[i].san}{getPref("moveIcons") && ["Book", "Brilliant", "Great", "Inaccuracy", "Mistake", "Blunder"].includes(kinds[i]) && <Badge kind={kinds[i]} />}
    </button>
  ) : <span />;

  return (
    <div className="rv">
      <header>
        <h2>Game review</h2>
        {left != null && <span className="rv-left">{left} of {DAILY_REVIEWS} free reviews left today</span>}
        <button onClick={onClose}>Close review</button>
      </header>
      <main>
        <section className="rv-play">
          {side(flip ? "w" : "b")}
          <div className="rv-row">
            {getPref("evalBar") && <div className={`rv-bar${flip ? " flip" : ""}`} role="img" aria-label={`Evaluation ${current ? text(current) : "pending"}`}>
              <div style={{ height: `${white * 100}%` }} />
              <span className={(white >= 0.5) !== flip ? "low" : "high"}>{current ? text(current).replace("+", "") : "…"}</span>
            </div>}
            <div className="rv-board" ref={board}>
              {cells.map(({ piece, square, light }, i) => (
                <div key={square} data-at={square} className="cg-wrap rv-square" style={{ background: !comparing && special(kind) && played.from === square
                  // A see-through wash of the badge colour on the square the piece left
                  ? `linear-gradient(${KINDS[kind][1]}66, ${KINDS[kind][1]}66), ${wood(light)}`
                  : wood(light, false, lastSide(played, square)) }}>
                  <Square piece={piece} square={square} index={i} light={light} />
                  {!comparing && special(kind) && played.to === square && <MoveEffect key={`${ply}${kind}`} from={played.from} color={KINDS[kind][1]} duration={getSpeed() && Math.max(getSpeed(), 650)} />}
                  {!comparing && kind && played.to === square && <Badge kind={kind} />}
                </div>
              ))}
              {(arrows || listed) && best && <Arrow move={best} flip={flip} />}
            </div>
          </div>
          {side(flip ? "b" : "w")}
        </section>
        <aside>
          <div className="rv-status" aria-live="polite">
            {failed ? "Stockfish could not load. Reload the page to try again." : analysed < fens.length ? <>Analysing position {analysed + 1} of {fens.length}<progress value={analysed} max={fens.length} /></> : "Analysis complete"}
          </div>
          {coach && <Coach moves={moves} evals={evals} color={color} ready={analysed === fens.length}
            note={played ? { title: <>{kind && <Badge kind={kind} />} {played.san}{kind ? ` · ${kind}` : ""}</>, score: evals[ply] && text(evals[ply]), text: said } : null} />}
          <OpeningName moves={moves.slice(0, ply).map(m => m.san)} />
          <div className="rv-card">
            {explanation ? <p style={{ whiteSpace: "pre-line" }}><Part text={explanation} n={typed} /></p>
              : (picked || !options.length) && <p>{picked ? `${toSan(shown, picked.move)} instead of ${played.san}.` : comparing ? `Better was ${san(shown)}.` : san(ply) ? `Arrow: ${new Chess(fens[ply]).turn() === "w" ? "White" : "Black"}’s best ${played ? "reply" : "move"}, ${san(ply)}.` : current ? "The game is over." : "Waiting for Stockfish."}</p>}
            {canImprove && <button onClick={() => setBetter(!better)}>{comparing ? "Back to the game move" : `Show better move (${san(ply - 1)})`}</button>}
            {options.length > 0 && <button className="rv-explain" aria-expanded={listed} onClick={() => { setListed(!listed); setChoice(null); }}>{picked ? "Back to the game move" : listed ? "Close explanation" : "Explain"}</button>}
            {listed && <div className="rv-better">
              {options.map((o, i) => (
                <button key={o.move} aria-pressed={choice === i} onClick={() => setChoice(i)}>
                  <span>{i + 1}. {toSan(ply - 1, o.move)}</span><span>{score(o)}</span>
                </button>
              ))}
              <small>Tap a move to see it. Plus favors White, minus favors Black.</small>
            </div>}
          </div>
          <div className="rv-moves" ref={list}>
            {moves.map((m, i) => i % 2 === 0 && <div className="rv-pair" key={i}><span>{i / 2 + 1}</span>{move(i)}{move(i + 1)}</div>)}
            {!moves.length && <p>This game has no moves to review.</p>}
          </div>
          <div className="rv-nav">
            {[["⏮", 0, "First"], ["◀", ply - 1, "Previous"], ["▶", ply + 1, "Next"], ["⏭", moves.length, "Last"]].map(([icon, n, name]) => (
              <button key={name} aria-label={name} onClick={() => go(n)}>{icon}&#xFE0E;</button>
            ))}
          </div>
          <div className="rv-options">
            <label><input type="checkbox" checked={sound} onChange={e => { setSound(e.target.checked); setOn(e.target.checked); }} /> Sound</label>
            <label><input type="checkbox" checked={arrows} onChange={e => setArrows(e.target.checked)} /> Best move arrow</label>
          </div>
          <table className="rv-summary">
            <thead><tr><th>White</th><th aria-label="Move type" /><th>Black</th></tr></thead>
            <tbody>{Object.keys(KINDS).map(k => {
              const count = c => {
                const n = kinds.filter((x, i) => x === k && moves[i].color === c).length;
                return <td className="rv-count" style={n ? { color: KINDS[k][1] } : undefined}>{n}</td>;
              };
              return <tr key={k}>{count("w")}<th scope="row"><span><Badge kind={k} />{k}</span></th>{count("b")}</tr>;
            })}</tbody>
          </table>
        </aside>
      </main>
    </div>
  );
}
