import { OpeningName } from "./Openings";
import GameShell from "./GameShell";
import BotPlayer from "./BotPlayer";
import Review, { Arrow } from "./Review";
import ResignButton from "./ResignButton";
import { useState, useEffect, useMemo, useRef } from "react";
import { Chess } from "chess.js";
import { useMoveSound, premoveSound } from "./sounds";
import { getPref } from "./prefs";
import { useSlide } from "./slide";
import { premoveTargets, premoved } from "./premove";
import Square, { wood, squareProps, castleTarget, lastSide } from "./Square";
import PromotionPicker, { usePromotion, isPromotion } from "./PromotionPicker";
import { supabase } from "./supabase";
import { LEVELS, think, toMove, scout, warmScout } from "./engine";
import { loadBot, saveBot, recordBotGame } from "./saves";
import "./bots.css";
import { useBrowse, Captured } from "./browse";
import EnginePicker from "./EnginePicker";

const page = { minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 25 };
// Resign keeps its own component, so its look is passed in
const resignStyle = { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", height: 48, padding: 0, background: "#2a3238", border: "1px solid #46525b", borderRadius: 11, fontSize: 15, fontWeight: "bold", boxShadow: "0 3px 0 #0b0d0e" };
const panel = { background: "#1c2023", padding: 28, borderRadius: 12, width: 230 };
const button = { background: "#81b64c", color: "white", border: "none", padding: 13, borderRadius: 7, cursor: "pointer", width: "100%", fontSize: 16, marginTop: 10 };
const gray = { ...button, background: "#343a40" };
const field = { display: "block", width: "100%", padding: 13, margin: "8px 0 14px", borderRadius: 7, border: "1px solid #444", background: "#111315", color: "white", fontSize: 16 };
const off = disabled => (disabled ? { opacity: 0.45, cursor: "default" } : null);
const size = "max(34px, min(calc((100vw - 64px - var(--side, 0px)) / 8), calc((100vh - 220px) / 8), 100px))";

const colours = [["w", "White", "#eee", "♔", "#111"], ["b", "Black", "#111", "♚", "#fff"], ["random", "Random", "linear-gradient(135deg, #eee 50%, #111 50%)", "?", "#81b64c"]];

function ColourPicker({ value, onChange, labelled }) {
  return (
    <div className={labelled ? "bp-colours" : undefined} style={labelled ? undefined : { display: "flex", gap: 10, justifyContent: "center", margin: "8px 0 14px" }}>
      {colours.map(([id, label, background, mark, color]) => labelled ? (
        <button key={id} aria-pressed={value === id} onClick={() => onChange(id)}>
          <span aria-hidden="true">{mark + "\uFE0E"}</span>{label}
        </button>
      ) : (
        <button key={id} title={label} aria-label={label} aria-pressed={value === id} onClick={() => onChange(id)}
          style={{ width: 52, height: 52, borderRadius: 8, background, color, fontSize: 28, fontWeight: "bold", cursor: "pointer", border: "1px solid #555", outline: value === id ? "3px solid #81b64c" : "none", outlineOffset: 2 }}>
          {mark + "\uFE0E"}
        </button>
      ))}
    </div>
  );
}

const NAMES = { K: "king", Q: "queen", R: "rook", B: "bishop", N: "knight", P: "pawn" };

// One move in the history: the piece that moved, then where it went
function Move({ san, white, latest, onClick }) {
  if (!san) return <span />;
  const castle = san[0] === "O";
  const letter = castle ? "K" : NAMES[san[0]] ? san[0] : "P"; // pawn moves start with a lowercase file
  const rest = (castle || letter === "P" ? san : san.slice(1)).replace("x", "\u00D7");
  const to = san.replace(/[+#]/g, "").replace(/=.*/, "").slice(-2);
  const label = castle ? "King castles" : `${NAMES[letter]} ${san.includes("x") ? "takes" : "to"} ${to}`;
  return (
    <span className="bp-move" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onClick} onKeyDown={e => e.key === "Enter" && onClick()} aria-current={latest || undefined} title={label} aria-label={label}>
      {/* The same piece art as the board */}
      <span className="cg-wrap bp-piece" aria-hidden="true"><piece className={`${NAMES[letter]} ${white ? "white" : "black"}`} /></span>
      {rest}
    </span>
  );
}

// Scrolls to the newest move by itself
function MoveList({ moves, at, onPick }) {
  const box = useRef(null);
  useEffect(() => { box.current.scrollTop = box.current.scrollHeight; }, [moves.length]);
  return (
    <div className="bp-moves" ref={box}>
      {!moves.length && <p className="bp-empty">No moves yet</p>}
      {moves.map((san, i) => i % 2 ? null : (
        <div key={i} className="bp-row">
          <span className="bp-number">{i / 2 + 1}.</span>
          <Move san={san} white latest={at === i + 1} onClick={() => onPick(i + 1)} />
          <Move san={moves[i + 1]} latest={at === i + 2} onClick={() => onPick(i + 2)} />
        </div>
      ))}
    </div>
  );
}

// Small line icons for the buttons
const Icon = ({ d }) => <svg className="bp-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

export default function Bots({ onExit, profile, menu }) {
  const [saved] = useState(loadBot);
  const [elo, setElo] = useState(LEVELS.includes(saved?.elo) ? saved.elo : Math.round((saved?.elo ?? 700) / 100) * 100); // older saves may hold 2250
  const [nextElo, setNextElo] = useState(elo); // chosen in the "New game" window
  const [picking, setPicking] = useState(false);
  const [color, setColor] = useState(saved?.color ?? "w");
  const [pref, setPref] = useState(saved?.pref ?? saved?.color ?? "w"); // what was picked, may be "random"
  const rollColor = () => setColor(pref === "random" ? (Math.random() < 0.5 ? "w" : "b") : pref);
  const [started, setStarted] = useState(saved?.started ?? false);
  const [history, setHistory] = useState(saved?.history ?? []);
  const [selected, setSelected] = useState(null);
  const [resigned, setResigned] = useState(saved?.resigned ?? false);
  const [failed, setFailed] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const game = useMemo(() => {
    const g = new Chess();
    history.forEach(h => g.move(toMove(h)));
    return g;
  }, [history]);
  const over = resigned || game.isGameOver();
  const myTurn = game.turn() === color;
  const [promotion, askPromotion, cancelPromotion] = usePromotion(started && !over && myTurn ? game.fen() : "");
  const [gameId, setGameId] = useState(() => saved?.gameId ?? String(Date.now()));

  // Keeps History up to date after every move; the same game is only listed once
  useEffect(() => {
    if (!started || !history.length) return;
    const result = !over ? "*" : game.isCheckmate() ? (game.turn() === "b" ? "1-0" : "0-1") : resigned ? (color === "w" ? "0-1" : "1-0") : "1/2-1/2";
    const copy = new Chess();
    copy.loadPgn(game.pgn());
    copy.setHeader("Result", result);
    supabase.auth.getSession().then(({ data }) => {
      const userId = data.session?.user.id;
      if (userId) recordBotGame({ id: gameId, userId, elo, color, result, pgn: copy.pgn(), date: Date.now() });
    });
  }, [started, over, gameId, history]);
  const { view, past: browsing, live, at, goTo } = useBrowse(game, { gameId, off: !started || reviewing });
  const past = browsing && !promotion;
  const board = past ? view : game;
  useMoveSound(board);
  useSlide(board);
  useEffect(() => saveBot({ elo, color, pref, started, history, resigned, gameId }), [elo, color, pref, started, history, resigned, gameId]);
  const [queue, setQueue] = useState([]); // premoves, played one per turn
  const virtual = premoved(game, queue);

  // Plays the premove once it is your turn, if it is legal by then
  useEffect(() => {
    if (!queue.length || !myTurn || over || promotion) return;
    const timer = setTimeout(() => {
      const [premove, ...rest] = queue;
      const to = castleTarget(game, premove.from, premove.to);
      const move = game.moves({ square: premove.from, verbose: true }).find(m => m.to === to);
      if (move?.promotion) askPromotion(premove.from, to); // a premove still lets you choose
      else if (move) setHistory([...history, premove.from + to]);
      setQueue(move ? rest : []); // if one is not possible, the ones after it are dropped
    }, 50);
    return () => clearTimeout(timer);
  }, [queue, myTurn, over, game, history]);


  // Hint: first click marks the piece to move, second draws an arrow to its square
  const fen = game.fen();
  const [hint, setHint] = useState({ fen: "", level: 0 });
  const [best, setBest] = useState({ fen: "", move: "" });
  const hintLevel = hint.fen === fen && started && !over && myTurn && !past ? hint.level : 0;
  const hintMove = hintLevel && best.fen === fen ? best.move : "";
  const searching = hintLevel > 0 && !hintMove;
  // Scouts the position as soon as it is your turn, so the hint is ready before you ask
  useEffect(warmScout, []); // loads before the first turn
  const scouting = started && !over && myTurn;
  const broke = useRef(false); // a failed search is tried again on the next click
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!scouting || best.fen === fen) return;
    return scout(history, move => setBest({ fen, move }), () => { broke.current = true; setHint({ fen: "", level: 0 }); });
  }, [scouting, fen, tries]);

  // Asks Stockfish for a move; cleanup cancels it after undo, resign or leaving
  useEffect(() => {
    if (!started || over || myTurn || failed) return;
    // Stockfish answers almost instantly, so wait a natural 1 to 2 seconds
    const started_at = Date.now(), pause = 1000 + Math.random() * 1000;
    let wait;
    const stop = think(history, elo, move => {
      wait = setTimeout(() => setHistory([...history, move]), Math.max(0, pause - (Date.now() - started_at)));
    }, () => setFailed(true));
    return () => { stop(); clearTimeout(wait); };
  }, [started, over, myTurn, failed, history, elo]);

  function reset() {
    setGameId(String(Date.now()));
    setQueue([]);
    setHistory([]);
    setSelected(null);
    cancelPromotion();
    setResigned(false);
    setFailed(false);
  }

  if (!started) {
    return (
      <GameShell {...menu} active="bots">
      <div style={page}>
        <div style={{ ...panel, width: "100%", maxWidth: 380, boxSizing: "border-box", margin: "auto" }}>
          <h2>Play Stockfish</h2>
          <EnginePicker elo={elo} onChange={v => { setElo(v); setNextElo(v); }} />
          <p style={{ marginBottom: 0 }}>Your colour</p>
          <ColourPicker value={pref} onChange={setPref} />
          <p style={{ color: "#aaa", fontSize: 14 }}>Levels are approximate. Bot games do not change your rating.</p>
          <button style={button} onClick={() => { reset(); rollColor(); setStarted(true); }}>Start game</button>
          <button style={gray} onClick={onExit}>Back to menu</button>
        </div>
      </div>
      </GameShell>
    );
  }

  if (reviewing) return <Review pgn={game.pgn()} color={color} onClose={() => setReviewing(false)} />;

  const targets = selected ? game.moves({ square: selected, verbose: true }) : [];

  function play(uci) {
    setHistory([...history, uci]);
    setSelected(null);
    cancelPromotion();
  }

  function clickSquare(square) {
    if (past) return live();
    if (over || promotion) return;
    if (!myTurn) {
      if (!getPref("premoves")) return;
      if (premoveTargets(virtual, selected).includes(square)) {
        setQueue([...queue, { from: selected, to: square }]);
        premoveSound();
        setSelected(null);
      } else if (virtual.get(square)?.color === color) setSelected(square);
      else { setQueue([]); setSelected(null); } // clicking elsewhere cancels them all
      return;
    }
    setQueue([]);
    const to = castleTarget(game, selected, square);
    const move = targets.find(m => m.to === to);
    if (move?.promotion) { askPromotion(selected, to); setSelected(null); }
    else if (move) play(selected + to);
    else setSelected(game.get(square)?.color === color ? square : null);
  }

  // Undo returns to your previous turn
  const keep = history.length - (myTurn ? 2 : 1);
  function undo() {
    live();
    setQueue([]);
    setHistory(history.slice(0, keep));
    setSelected(null);
    cancelPromotion();
    setFailed(false);
  }

  const winner = (resigned ? color === "b" : game.turn() === "b") ? "White" : "Black";
  const status = resigned ? `You resigned. ${winner} wins.`
    : game.isCheckmate() ? `Checkmate! ${winner} wins.`
    : game.isStalemate() ? "Draw by stalemate."
    : game.isInsufficientMaterial() ? "Draw: not enough material."
    : game.isThreefoldRepetition() ? "Draw by repetition."
    : game.isDraw() ? "Draw by the 50-move rule."
    : failed ? "Stockfish could not load."
    : !myTurn ? "Stockfish is thinking..."
    : game.isCheck() ? "Check! Your move."
    : "Your move.";

  const squares = board.board().flatMap((row, r) =>
    row.map((piece, c) => ({ piece, square: "abcdefgh"[c] + (8 - r), light: (r + c) % 2 === 0 })));
  if (color === "b") squares.reverse();
  const lastMove = board.history({ verbose: true }).at(-1); // once per redraw, not once per square

  return (
    <GameShell {...menu} playing={!over} active="bots">
    <div style={page}>
      <main style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 24, flexWrap: "wrap" }}>
        <div>
          <BotPlayer bot elo={elo} />
          <Captured chess={board} color={color === "w" ? "b" : "w"} />
          {past && <div style={{ margin: "8px 0" }}><button onClick={live} style={{ background: "#f0c674", border: "none", borderRadius: 7, padding: "8px 12px", cursor: "pointer" }}>Viewing an earlier move. Back to current</button></div>}
          <div onContextMenu={e => { e.preventDefault(); setQueue([]); setSelected(null); }} style={{ display: "grid", gridTemplateColumns: `repeat(8, ${size})`, border: "5px solid #262a2d", position: "relative", width: "fit-content" }}>
            {squares.map(({ piece, square, light }, index) => {
              const target = past ? false : myTurn ? targets.some(m => m.to === square) : !over && premoveTargets(virtual, selected).includes(square);
              const shown = !past && !over && queue.length ? virtual.get(square) : piece;
              const ghost = !past && !over && !!shown && queue.some(m => m.to === square);
              return (
                <div key={square} className="cg-wrap" {...squareProps(square, clickSquare, !past && !over && shown?.color === color)} style={{
                  width: size, height: size, display: "flex", justifyContent: "center", alignItems: "center",
                  position: "relative", cursor: "pointer", touchAction: "none", userSelect: "none",
                  background: wood(light, (!past && selected === square) || promotion?.from === square || promotion?.to === square, lastSide(lastMove, square)),
                  color: piece?.color === "w" ? "#fff" : "#111",
                  textShadow: piece?.color === "w" ? "1px 2px 3px #333" : "none"
                }}>
                  <Square gray={ghost} piece={shown} square={square} index={index} light={light} dot={target} />
                  {hintMove.slice(0, 2) === square && <span style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 0 5px #ffd23f, inset 0 0 18px 6px #ffd23f99", pointerEvents: "none" }} />}
                </div>
              );
            })}
            {hintLevel === 2 && hintMove && <Arrow move={hintMove} flip={color === "b"} />}
            {promotion && <PromotionPicker chess={game} move={promotion} flipped={color === "b"} onCancel={() => { cancelPromotion(); setQueue([]); }}
              onPick={p => play(promotion.from + promotion.to + p)} />}
          </div>
          <Captured chess={board} color={color} />
          <BotPlayer profile={profile} elo={profile?.elo} />
        </div>

        <section className="bp">
          <div className="bp-title">
            <h2>Stockfish</h2>
            <span className="bp-elo">{elo} ELO</span>
          </div>
          <div className="bp-status" aria-live="polite">
            <i className={over || failed ? "over" : myTurn ? "" : "waiting"} />{status}
          </div>
          <div className="bp-history">
            <div className="bp-opening"><OpeningName moves={game.history()} /></div>
            <MoveList moves={game.history()} at={at} onPick={goTo} />
          </div>
          {over && history.length > 0 && <button className="bp-button bp-primary" onClick={() => setReviewing(true)}>Review game</button>}
          {failed && <button className="bp-button" onClick={() => setFailed(false)}>Try again</button>}
          {!over && (
            <button className="bp-button" disabled={!myTurn || past || hintLevel === 2} onClick={() => { if (broke.current) { broke.current = false; setTries(tries + 1); } setHint({ fen, level: hintLevel + 1 }); }}>
              <Icon d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z" />
              {searching ? "Finding a hint..." : hintLevel ? "Show the square" : "Hint"}
            </button>
          )}
          <div className="bp-actions">
            <button className="bp-button bp-undo" disabled={keep < 0 || resigned} onClick={undo}>
              <Icon d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />Undo
            </button>
            <ResignButton disabled={over} style={resignStyle} onResign={() => { setResigned(true); setQueue([]); cancelPromotion(); setSelected(null); }}>
              <Icon d="M5 21V4M5 4h11l-2 4 2 4H5" />Resign
            </ResignButton>
          </div>
          {/* Only shown once the game has ended, so nothing distracts while playing */}
          {over && (
            <button className="bp-button bp-primary" onClick={() => { setNextElo(elo); setPicking(true); }}>
              <Icon d="M12 5v14M5 12h14" />New game
            </button>
          )}
          <button className="bp-button bp-quiet" onClick={onExit}><Icon d="M15 6l-6 6 6 6" />Back to menu</button>
        </section>
        {over && picking && (
          <div className="ng-shade" onClick={e => e.target === e.currentTarget && setPicking(false)} onKeyDown={e => e.key === "Escape" && setPicking(false)}>
            <div className="bp" role="dialog" aria-modal="true" aria-label="New game">
              <div className="bp-title">
                <h2>New game</h2>
                <span className="bp-elo">{nextElo} ELO</span>
              </div>
              <EnginePicker elo={nextElo} onChange={setNextElo} />
              <ColourPicker value={pref} onChange={setPref} labelled />
              <button className="bp-button bp-primary" autoFocus onClick={() => { reset(); setElo(nextElo); rollColor(); setPicking(false); }}>Start game</button>
              <button className="bp-button bp-quiet" onClick={() => setPicking(false)}>Cancel</button>
            </div>
          </div>
        )}
      </main>
    </div>
    </GameShell>
  );
}
