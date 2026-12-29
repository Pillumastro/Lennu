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
.pz { min-height: 100vh; box-sizing: border-box; background: #111315; color: #f2f0ea; font-family: system-ui, "Segoe UI", sans-serif; text-align: left; padding: 24px 12px; display: flex; flex-wrap: wrap; gap: 24px; justify-content: center; align-content: center; align-items: stretch; }
.pz-board { align-self: center; border-radius: 6px; box-shadow: 0 0 0 6px #262a2d, 0 24px 48px #0008; margin: 6px; }
.pz-panel { width: 320px; max-width: 100%; display: flex; flex-direction: column; gap: 18px; background: #1b1f22; border-radius: 14px; padding: 20px; box-sizing: border-box; }
.pz-panel button { font: 600 14px/1 system-ui, sans-serif; min-height: 44px; border: 0; border-radius: 10px; background: #2a3035; color: #f2f0ea; cursor: pointer; }
.pz-panel button:hover:not(:disabled) { background: #343c42; }
.pz-panel button:focus-visible { outline: 2px solid #a7d676; outline-offset: 2px; }
.pz-panel button:disabled { opacity: 0.4; cursor: default; }
.pz-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; background: #121517; padding: 4px; border-radius: 12px; }
.pz-panel .pz-tabs button { background: transparent; color: #9aa4ab; }
.pz-panel .pz-tabs button[aria-pressed=true] { background: #2a3035; color: #fff; }
.pz-head { display: flex; gap: 14px; align-items: center; }
.pz-side { flex: none; width: 46px; height: 46px; border-radius: 12px; border: 2px solid #59636a; }
.pz-panel h2 { margin: 0; font: 700 24px/1.2 system-ui, sans-serif; color: #fff; }
.pz-sub { color: #9aa4ab; font-size: 14px; }
.pz-track { display: flex; gap: 6px; }
.pz-track span { flex: 1; height: 8px; border-radius: 4px; background: #2a3035; transition: background 0.3s; }
.pz-track span.on { background: #81b64c; }
.pz-status { padding: 14px; border-radius: 10px; background: #23282c; font-weight: 600; font-size: 15px; }
.pz-status.good { background: #27401b; color: #d3f0b8; }
.pz-status.bad { background: #4a2326; color: #ffd0d0; }
.pz-actions { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 8px; }
.pz-panel button.go { background: #81b64c; color: #11200a; font-size: 16px; min-height: 52px; box-shadow: 0 4px 0 #557d2f; }
.pz-panel button.go:hover { background: #93c95c; }
.pz-foot { margin-top: auto; border-top: 1px solid #2c3236; padding-top: 16px; }
.pz-row { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 10px; color: #9aa4ab; }
.pz-row b { color: #fff; }
.pz-week { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; text-align: center; font-size: 12px; color: #9aa4ab; }
.pz-week i { display: block; aspect-ratio: 1; border-radius: 8px; background: #2a3035; margin-bottom: 4px; }
.pz-week i.on { background: #e8a33d; }
.pz-week i.now { box-shadow: inset 0 0 0 2px #f2f0ea; }
.pz-list { display: grid; grid-template-columns: repeat(9, 1fr); gap: 4px; }
.pz-panel .pz-list button { min-height: 28px; padding: 0; font-size: 12px; border-radius: 6px; }
.pz-panel .pz-list button.done { background: #3d5c28; }
.pz-panel .pz-list button[aria-current=true] { box-shadow: inset 0 0 0 2px #f2f0ea; }
.pz-miss { position: absolute; inset: 0; background: #d9484899; pointer-events: none; animation: pz-shake 0.35s; }
@keyframes pz-shake { 25% { transform: translateX(-8%); } 75% { transform: translateX(8%); } }
@media (prefers-reduced-motion: reduce) { .pz-miss { animation: none; } }
`;
const size = "max(34px, min(calc((100vw - 64px - var(--side, 0px)) / 8), calc((100vh - 120px) / 8), 80px))";

export default function Puzzles({ profile, loggedIn, onSelect }) {
  const [saved, setSaved] = useState(load);
  const [mode, setMode] = useState("daily");
  // The Lichess set (CC0) is only downloaded when Practice is opened
  const [set, setSet] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (mode !== "practice" || set) return;
    setFailed(false);
    fetch("/lichess-puzzles.json")
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(rows => setSet(rows.map(([id, fen, line, rating]) => ({ id, fen, rating, line: line.split(" "), n: Math.ceil(line.split(" ").length / 2) }))))
      .catch(() => setFailed(true));
  }, [mode, set]);
  const practice = mode === "practice";
  const loading = practice && !set;
  const day = today() % PUZZLES.length;
  const index = practice ? (set ? (saved.next ?? 0) % set.length : 0) : day;
  const puzzle = practice && set ? set[index] : PUZZLES[day];
  const [played, setPlayed] = useState([]);
  const [selected, setSelected] = useState(null);
  const [wrong, setWrong] = useState(null); // { square, n } of the last miss
  const [hint, setHint] = useState(false);
  const [showing, setShowing] = useState(false);

  const chess = useMemo(() => {
    const game = new Chess(puzzle.fen);
    played.forEach(m => game.move(toMove(m)));
    return game;
  }, [puzzle, played]);
  const me = puzzle.fen.split(" ")[1];
  const solved = chess.isCheckmate() || played.length === puzzle.line.length;
  const myTurn = !loading && !solved && !showing && chess.turn() === me;
  const [promotion, askPromotion, cancelPromotion] = usePromotion(myTurn ? chess.fen() : "");
  useMoveSound(chess);
  useSlide(chess);

  function restart() {
    setPlayed([]);
    setSelected(null);
    setWrong(null);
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
    if (loading || solved || (!showing && chess.turn() === me)) return;
    const reply = puzzle.line[played.length];
    if (!reply) return;
    const id = setTimeout(() => setPlayed([...played, reply]), 700);
    return () => clearTimeout(id);
  }, [played, showing, puzzle]);

  // Remembers solved puzzles. The streak only counts the daily one, without seeing the answer
  useEffect(() => {
    if (!solved || showing) return;
    const values = practice ? { solved: [...new Set([...(saved.solved ?? []), puzzle.id])] } : {};
    if (mode === "daily" && saved.last !== today()) {
      values.last = today();
      values.streak = saved.last === today() - 1 ? saved.streak + 1 : 1;
    }
    save(values);
  }, [solved]);

  function tryMove(from, to, piece) {
    const uci = from + to + (piece || "");
    const next = new Chess(chess.fen());
    next.move(toMove(uci));
    setSelected(null);
    setHint(false);
    // Any checkmate counts, even a different one from the stored answer
    if (uci === puzzle.line[played.length] || next.isCheckmate()) {
      setWrong(null);
      setPlayed([...played, uci]);
    } else setWrong({ square: to, n: (wrong?.n ?? 0) + 1 });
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
  const done = saved.solved ?? [];
  const moves = Math.ceil(played.length / 2);
  const goTo = i => { restart(); save({ next: i }); };
  const lastMove = chess.history({ verbose: true }).at(-1);
  const [tone, status] = loading ? [failed ? "bad" : "", failed ? "Could not load puzzles. Check your connection and reopen Practice." : "Loading puzzles…"]
    : solved ? ["good", showing ? "That was the solution." : "Puzzle solved."]
    : showing ? ["", "Playing the solution…"]
    : wrong ? ["bad", "Not that one. Try again."]
    : played.length ? ["good", "Good move. Keep going."]
    : ["", "Find the winning move."];

  return (
    <GameShell profile={profile} loggedIn={loggedIn} active="puzzles" onSelect={onSelect}>
      <style>{css}</style>
      <div className="pz">
        <div className="pz-board" style={{ display: "grid", gridTemplateColumns: `repeat(8, ${size})`, position: "relative" }}>
          {cells.map(({ piece, square, light }, i) => (
            <div key={square} className="cg-wrap" {...squareProps(square, click, myTurn && piece?.color === me)} style={{
              width: size, height: size, position: "relative", display: "flex", cursor: "pointer", touchAction: "none", userSelect: "none",
              background: wood(light, selected === square || hinted === square || promotion?.from === square || promotion?.to === square || lastMove?.from === square || lastMove?.to === square)
            }}>
              <Square piece={piece} square={square} index={i} light={light} dot={targets.includes(square)} />
              {wrong?.square === square && <span key={wrong.n} className="pz-miss" />}
            </div>
          ))}
          {promotion && <PromotionPicker chess={chess} move={promotion} flipped={me === "b"} onCancel={cancelPromotion}
            onPick={p => { cancelPromotion(); tryMove(promotion.from, promotion.to, p); }} />}
        </div>

        <section className="pz-panel">
          <div className="pz-tabs">
            {[["daily", "Daily puzzle"], ["practice", "Practice"]].map(([id, label]) => (
              <button key={id} aria-pressed={mode === id} onClick={() => { restart(); setFailed(false); setMode(id); }}>{label}</button>
            ))}
          </div>
          <div className="pz-head">
            <span className="pz-side" style={{ background: me === "w" ? "#f2f0ea" : "#08090a" }} />
            <div>
              <h2>{me === "w" ? "White" : "Black"} to move</h2>
              <div className="pz-sub">{practice && set ? `Rating ${puzzle.rating}, puzzle ${(index + 1).toLocaleString()} of ${set.length.toLocaleString()}` : `Mate in ${puzzle.n}`}</div>
            </div>
          </div>
          <div className="pz-track" role="img" aria-label={`${moves} of ${puzzle.n} moves played`}>
            {Array.from({ length: puzzle.n }, (_, i) => <span key={i} className={i < moves ? "on" : ""} />)}
          </div>
          <div className={`pz-status ${tone}`} role="status">{status}</div>
          <div className="pz-actions">
            <button disabled={!myTurn} onClick={() => setHint(true)}>Hint</button>
            <button disabled={loading || solved || showing} onClick={() => { setShowing(true); setSelected(null); setHint(false); setWrong(null); }}>Solution</button>
            <button disabled={!played.length && !wrong} onClick={restart}>Retry</button>
          </div>
          {practice && set && <div className="pz-actions">
            <button disabled={!index} onClick={() => goTo(index - 1)}>Previous</button>
            <button onClick={() => goTo(Math.floor(Math.random() * set.length))}>Random</button>
          </div>}
          {practice && set && <button className="go" onClick={() => goTo((index + 1) % set.length)}>Next puzzle</button>}
          <div className="pz-foot">
            {mode === "daily" ? (
              <>
                <div className="pz-row">Daily streak <b>{streak} {streak === 1 ? "day" : "days"}</b></div>
                <div className="pz-week">
                  {Array.from({ length: 7 }, (_, i) => {
                    const day = today() - 6 + i;
                    const on = streak > 0 && day <= saved.last && day > saved.last - streak;
                    return (
                      <div key={day}>
                        <i className={`${on ? "on" : ""} ${i === 6 ? "now" : ""}`} />
                        {new Date(day * 86400000).toLocaleDateString("en", { weekday: "narrow", timeZone: "UTC" })}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="pz-row">Solved <b>{done.length.toLocaleString()}</b></div>
                <div className="pz-sub">Puzzles get harder as you go. From the Lichess puzzle database.</div>
              </>
            )}
          </div>
        </section>
      </div>
    </GameShell>
  );
}
