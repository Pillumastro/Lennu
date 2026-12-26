import { OpeningName } from "./Openings";
import Logo from "./Logo";
import BotPlayer from "./BotPlayer";
import Review from "./Review";
import ResignButton from "./ResignButton";
import { useState, useEffect, useMemo } from "react";
import { Chess } from "chess.js";
import { useMoveSound } from "./sounds";
import { useSlide, getSpeed } from "./slide";
import { premoveTargets } from "./premove";
import Square, { wood, squareProps, castleTarget } from "./Square";
import { supabase } from "./supabase";
import { LEVELS, think, toMove } from "./engine";
import { loadBot, saveBot, recordBotGame } from "./saves";

const pieces = {
  w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
  b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" }
};
const page = { minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 25 };
const panel = { background: "#1c2023", padding: 28, borderRadius: 12, width: 230 };
const button = { background: "#81b64c", color: "white", border: "none", padding: 13, borderRadius: 7, cursor: "pointer", width: "100%", fontSize: 16, marginTop: 10 };
const gray = { ...button, background: "#343a40" };
const field = { display: "block", width: "100%", padding: 13, margin: "8px 0 14px", borderRadius: 7, border: "1px solid #444", background: "#111315", color: "white", fontSize: 16 };
const off = disabled => (disabled ? { opacity: 0.45, cursor: "default" } : null);
const size = "max(34px, min(calc((100vw - 64px) / 8), calc((100vh - 270px) / 8), 90px))";

const colours = [["w", "White", "#eee", "♔", "#111"], ["b", "Black", "#111", "♚", "#fff"], ["random", "Random", "linear-gradient(135deg, #eee 50%, #111 50%)", "?", "#81b64c"]];

function ColourPicker({ value, onChange }) {
  return (
    <div style={{ display: "flex", gap: 10, justifyContent: "center", margin: "8px 0 14px" }}>
      {colours.map(([id, label, background, mark, color]) => (
        <button key={id} title={label} aria-label={label} aria-pressed={value === id} onClick={() => onChange(id)}
          style={{ width: 52, height: 52, borderRadius: 8, background, color, fontSize: 28, fontWeight: "bold", cursor: "pointer", border: "1px solid #555", outline: value === id ? "3px solid #81b64c" : "none", outlineOffset: 2 }}>
          {mark + "\uFE0E"}
        </button>
      ))}
    </div>
  );
}

// Scrolls to the newest move by itself
function MoveList({ moves }) {
  return (
    <div ref={el => { if (el) el.scrollTop = el.scrollHeight; }}
      style={{ height: 130, overflowY: "auto", background: "#111315", borderRadius: 7, padding: "6px 10px", textAlign: "left", fontSize: 15 }}>
      {!moves.length && <span style={{ color: "#777" }}>No moves yet</span>}
      {moves.map((move, i) => i % 2 ? null : (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "36px 1fr 1fr", padding: "2px 0" }}>
          <span style={{ color: "#777" }}>{i / 2 + 1}.</span><span>{move}</span><span>{moves[i + 1]}</span>
        </div>
      ))}
    </div>
  );
}

export default function Bots({ onExit, profile }) {
  const [saved] = useState(loadBot);
  const [elo, setElo] = useState(saved?.elo ?? 700);
  const [nextElo, setNextElo] = useState(elo); // used from the next game on
  const [color, setColor] = useState(saved?.color ?? "w");
  const [pref, setPref] = useState(saved?.pref ?? saved?.color ?? "w"); // what was picked, may be "random"
  const rollColor = () => setColor(pref === "random" ? (Math.random() < 0.5 ? "w" : "b") : pref);
  const [started, setStarted] = useState(saved?.started ?? false);
  const [history, setHistory] = useState(saved?.history ?? []);
  const [selected, setSelected] = useState(null);
  const [promotion, setPromotion] = useState(null);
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
  useMoveSound(game);
  useSlide(game);
  useEffect(() => saveBot({ elo, color, pref, started, history, resigned, gameId }), [elo, color, pref, started, history, resigned, gameId]);
  const [premove, setPremove] = useState(null);

  // Plays the premove once it is your turn, if it is legal by then
  useEffect(() => {
    if (!premove || !myTurn || over) return;
    const timer = setTimeout(() => {
      const to = castleTarget(game, premove.from, premove.to);
      const move = game.moves({ square: premove.from, verbose: true }).find(m => m.to === to);
      if (move) setHistory([...history, premove.from + to + (move.promotion ? "q" : "")]);
      setPremove(null);
    }, getSpeed() + 150);
    return () => clearTimeout(timer);
  }, [premove, myTurn, over, game, history]);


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
    setPremove(null);
    setHistory([]);
    setSelected(null);
    setPromotion(null);
    setResigned(false);
    setFailed(false);
  }

  if (!started) {
    return (
      <div style={page}>
        <div style={{ ...panel, width: "100%", maxWidth: 380, boxSizing: "border-box", margin: "auto" }}>
          <Logo onHome={onExit} />
          <h2>Play Stockfish</h2>
          <label>Difficulty
            <select style={field} value={elo} onChange={e => { setElo(Number(e.target.value)); setNextElo(Number(e.target.value)); }}>
              {LEVELS.map(l => <option key={l} value={l}>{l} ELO</option>)}
            </select>
          </label>
          <p style={{ marginBottom: 0 }}>Your colour</p>
          <ColourPicker value={pref} onChange={setPref} />
          <p style={{ color: "#aaa", fontSize: 14 }}>Levels are approximate. Bot games do not change your rating.</p>
          <button style={button} onClick={() => { reset(); rollColor(); setStarted(true); }}>Start game</button>
          <button style={gray} onClick={onExit}>Back to menu</button>
        </div>
      </div>
    );
  }

  if (reviewing) return <Review pgn={game.pgn()} color={color} onClose={() => setReviewing(false)} />;

  const targets = selected ? game.moves({ square: selected, verbose: true }) : [];

  function play(uci) {
    setHistory([...history, uci]);
    setSelected(null);
    setPromotion(null);
  }

  function clickSquare(square) {
    if (over || promotion) return;
    if (!myTurn) {
      setPremove(null);
      if (!premove && premoveTargets(game, selected).includes(square)) {
        setPremove({ from: selected, to: square });
        setSelected(null);
      } else setSelected(game.get(square)?.color === color ? square : null);
      return;
    }
    const to = castleTarget(game, selected, square);
    const move = targets.find(m => m.to === to);
    if (move?.promotion) setPromotion(selected + square);
    else if (move) play(selected + to);
    else setSelected(game.get(square)?.color === color ? square : null);
  }

  // Undo returns to your previous turn
  const keep = history.length - (myTurn ? 2 : 1);
  function undo() {
    setPremove(null);
    setHistory(history.slice(0, keep));
    setSelected(null);
    setPromotion(null);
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

  const squares = game.board().flatMap((row, r) =>
    row.map((piece, c) => ({ piece, square: "abcdefgh"[c] + (8 - r), light: (r + c) % 2 === 0 })));
  if (color === "b") squares.reverse();

  return (
    <div style={page}>
      <Logo onHome={onExit} />
      <main style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 50, flexWrap: "wrap", marginTop: 25 }}>
        <div>
          <BotPlayer bot elo={elo} />
          <div style={{ display: "grid", gridTemplateColumns: `repeat(8, ${size})`, border: "5px solid #262a2d" }}>
            {squares.map(({ piece, square, light }, index) => {
              const target = myTurn ? targets.some(m => m.to === square) : !over && premoveTargets(game, selected).includes(square);
              const ghost = !over && premove?.to === square;
              const shown = ghost ? game.get(premove.from) : !over && premove?.from === square ? null : piece;
              return (
                <div key={square} className="cg-wrap" {...squareProps(square, clickSquare, !over && piece?.color === color)} style={{
                  width: size, height: size, display: "flex", justifyContent: "center", alignItems: "center",
                  position: "relative", cursor: "pointer", touchAction: "none", userSelect: "none",
                  background: wood(light, selected === square),
                  color: piece?.color === "w" ? "#fff" : "#111",
                  textShadow: piece?.color === "w" ? "1px 2px 3px #333" : "none"
                }}>
                  <Square gray={ghost} piece={shown} square={square} index={index} light={light} dot={target} />
                </div>
              );
            })}
          </div>
          <BotPlayer profile={profile} elo={profile?.elo} />
        </div>

        <section style={panel}>
          <h2>Stockfish</h2>
          <p style={{ color: "#81b64c", fontSize: 24 }}>{elo} ELO</p>
          <p style={{ color: "#aaa" }}>{status}</p>
          <OpeningName moves={game.history()} />
          <MoveList moves={game.history()} />
          {promotion && (
            <div style={{ display: "flex", gap: 6 }}>
              {["q", "r", "b", "n"].map(p => (
                <button key={p} aria-label={`Promote to ${p}`} style={{ ...button, fontSize: 28 }} onClick={() => play(promotion + p)}>
                  {pieces[color][p] + "\uFE0E"}
                </button>
              ))}
            </div>
          )}
          {over && history.length > 0 && <button style={button} onClick={() => setReviewing(true)}>Review game</button>}
          {failed && <button style={button} onClick={() => setFailed(false)}>Try again</button>}
          <button style={button} onClick={() => { reset(); setElo(nextElo); rollColor(); }}>New game</button>
          <button style={{ ...button, ...off(keep < 0 || resigned) }} disabled={keep < 0 || resigned} onClick={undo}>Undo</button>
          <ResignButton style={button} disabled={over} onResign={() => { setResigned(true); setPremove(null); setPromotion(null); setSelected(null); }} />
          <div style={{ borderTop: "1px solid #333a3f", marginTop: 16, paddingTop: 4 }}>
            <p style={{ color: "#aaa", fontSize: 14 }}>Next game</p>
            <label>Level
              <select style={field} value={nextElo} onChange={e => setNextElo(Number(e.target.value))}>
                {LEVELS.map(l => <option key={l} value={l}>{l} ELO</option>)}
              </select>
            </label>
            <ColourPicker value={pref} onChange={setPref} />
          </div>
          <button style={gray} onClick={onExit}>Back to menu</button>
        </section>
      </main>
    </div>
  );
}
