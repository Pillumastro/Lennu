import { useState, useEffect, useMemo } from "react";
import { Chess } from "chess.js";
import GameShell from "./GameShell";
import Square, { wood, squareProps, castleTarget } from "./Square";
import PromotionPicker, { usePromotion, isPromotion } from "./PromotionPicker";
import { useMoveSound } from "./sounds";
import { useSlide } from "./slide";
import { toMove } from "./engine";
import PUZZLES from "./puzzles.json";

// Every solution in puzzles.json was checked with Stockfish
const KEY = "1chess-puzzles";
const today = () => Math.floor(Date.now() / 86400000); // changes at midnight UTC

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

const css = `
.pz { min-height: 100vh; background: #111315; color: white; font-family: Arial, sans-serif; padding: 24px 12px; display: flex; flex-wrap: wrap; gap: 24px; justify-content: center; align-items: center; }
.pz-panel { width: 280px; max-width: 100%; background: #1c2023; border-radius: 12px; padding: 18px; box-sizing: border-box; }
.pz-panel h2 { margin: 0 0 4px; }
.pz-tabs, .pz-actions { display: flex; gap: 8px; margin-top: 12px; }
.pz button { flex: 1; min-height: 44px; border-radius: 11px; border: 1px solid #46525b; background: #2a3238; color: white; font-size: 14px; font-weight: bold; cursor: pointer; }
.pz button[aria-pressed=true] { border-color: #81b64c; background: #23301c; }
.pz button.go { background: #81b64c; border-color: #81b64c; }
.pz button:disabled { opacity: 0.45; cursor: default; }
.pz-status { margin-top: 14px; padding: 12px; border-radius: 8px; background: #2a2d30; font-weight: bold; }
.pz-status.good { background: #2f4a1f; }
.pz-status.bad { background: #55292a; }
`;
const size = "max(34px, min(calc((100vw - 64px - var(--side, 0px)) / 8), calc((100vh - 120px) / 8), 80px))";

export default function Puzzles({ profile, loggedIn, onSelect }) {
  const [saved, setSaved] = useState(load);
  const [mode, setMode] = useState("daily");
  const index = mode === "daily" ? today() % PUZZLES.length : (saved.next ?? 0) % PUZZLES.length;
  const puzzle = PUZZLES[index];
  const [played, setPlayed] = useState([]);
  const [selected, setSelected] = useState(null);
  const [wrong, setWrong] = useState(false);
  const [hint, setHint] = useState(false);
  const [showing, setShowing] = useState(false);

  const chess = useMemo(() => {
    const game = new Chess(puzzle.fen);
    played.forEach(m => game.move(toMove(m)));
    return game;
  }, [puzzle, played]);
  const me = puzzle.fen.split(" ")[1];
  const solved = chess.isCheckmate();
  const myTurn = !solved && !showing && chess.turn() === me;
  const [promotion, askPromotion, cancelPromotion] = usePromotion(myTurn ? chess.fen() : "");
  useMoveSound(chess);
  useSlide(chess);

  function restart() {
    setPlayed([]);
    setSelected(null);
    setWrong(false);
    setHint(false);
    setShowing(false);
    cancelPromotion();
  }

  function save(values) {
    const next = { ...saved, ...values };
    setSaved(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
  }

  // The defender's reply, or the rest of the solution when it was asked for
  useEffect(() => {
    if (solved || (!showing && chess.turn() === me)) return;
    const reply = puzzle.line[played.length];
    if (!reply) return;
    const id = setTimeout(() => setPlayed([...played, reply]), 700);
    return () => clearTimeout(id);
  }, [played, showing, puzzle]);

  // The streak only counts the daily puzzle, solved without seeing the answer
  useEffect(() => {
    if (!solved || showing || mode !== "daily" || saved.last === today()) return;
    save({ last: today(), streak: saved.last === today() - 1 ? saved.streak + 1 : 1 });
  }, [solved]);

  function tryMove(from, to, piece) {
    const uci = from + to + (piece || "");
    const next = new Chess(chess.fen());
    next.move(toMove(uci));
    setSelected(null);
    setHint(false);
    // Any checkmate counts, even a different one from the stored answer
    if (uci === puzzle.line[played.length] || next.isCheckmate()) {
      setWrong(false);
      setPlayed([...played, uci]);
    } else setWrong(true);
  }

  function click(square) {
    if (!myTurn || promotion) return;
    const to = castleTarget(chess, selected, square);
    if (selected && chess.moves({ square: selected, verbose: true }).some(m => m.to === to)) {
      if (isPromotion(chess, selected, to)) askPromotion(selected, to);
      else tryMove(selected, to);
    } else setSelected(chess.get(square)?.color === me ? square : null);
  }

  const targets = selected ? chess.moves({ square: selected, verbose: true }).map(m => m.to) : [];
  const cells = chess.board().flatMap((row, r) =>
    row.map((piece, c) => ({ piece, square: "abcdefgh"[c] + (8 - r), light: (r + c) % 2 === 0 })));
  if (me === "b") cells.reverse();
  const hinted = hint ? puzzle.line[played.length]?.slice(0, 2) : null;
  const streak = saved.last >= today() - 1 ? saved.streak : 0;
  const [tone, status] = solved ? ["good", showing ? "That was the solution." : "Solved! Checkmate."]
    : showing ? ["", "Playing the solution..."]
    : wrong ? ["bad", "Not that one. Try again."]
    : played.length ? ["good", "Good move. Keep going."]
    : ["", `${me === "w" ? "White" : "Black"} to move.`];

  return (
    <GameShell profile={profile} loggedIn={loggedIn} active="puzzles" onSelect={onSelect}>
      <style>{css}</style>
      <div className="pz">
        <div style={{ display: "grid", gridTemplateColumns: `repeat(8, ${size})`, border: "5px solid #262a2d", position: "relative" }}>
          {cells.map(({ piece, square, light }, i) => (
            <div key={square} className="cg-wrap" {...squareProps(square, click, myTurn && piece?.color === me)} style={{
              width: size, height: size, position: "relative", display: "flex", cursor: "pointer", touchAction: "none", userSelect: "none",
              background: wood(light, selected === square || hinted === square || promotion?.from === square || promotion?.to === square)
            }}>
              <Square piece={piece} square={square} index={i} light={light} dot={targets.includes(square)} />
            </div>
          ))}
          {promotion && <PromotionPicker chess={chess} move={promotion} flipped={me === "b"} onCancel={cancelPromotion}
            onPick={p => { cancelPromotion(); tryMove(promotion.from, promotion.to, p); }} />}
        </div>

        <section className="pz-panel">
          <h2>Mate in {puzzle.n}</h2>
          <div style={{ color: "#aaa" }}>{mode === "daily" ? "Today’s puzzle" : `Puzzle ${index + 1} of ${PUZZLES.length}`} · 🔥 {streak} day streak</div>
          <div className="pz-tabs">
            {[["daily", "Daily"], ["practice", "Practice"]].map(([id, label]) => (
              <button key={id} aria-pressed={mode === id} onClick={() => { restart(); setMode(id); }}>{label}</button>
            ))}
          </div>
          <div className={`pz-status ${tone}`} role="status">{status}</div>
          <div className="pz-actions">
            <button disabled={!myTurn} onClick={() => setHint(true)}>Hint</button>
            <button disabled={solved || showing} onClick={() => { setShowing(true); setSelected(null); setHint(false); }}>Solution</button>
            <button disabled={!played.length && !wrong} onClick={restart}>Retry</button>
          </div>
          {mode === "practice" && (
            <div className="pz-actions">
              <button className="go" onClick={() => { restart(); save({ next: (index + 1) % PUZZLES.length }); }}>Next puzzle</button>
            </div>
          )}
        </section>
      </div>
    </GameShell>
  );
}
