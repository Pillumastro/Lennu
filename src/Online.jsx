import Logo from "./Logo";
import { useState, useEffect } from "react";
import { Chess } from "chess.js";
import { useMoveSound } from "./sounds";
import { useSlide } from "./slide";
import { premoveTargets } from "./premove";
import Square, { wood, squareProps, castleTarget } from "./Square";
import { supabase } from "./supabase";
import Avatar from "./Avatar";
import PlayerProfile from "./PlayerProfile";

const pieces = {
  w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
  b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" }
};
function PlayerBar({ player, side, onOpen }) {
  return (
    <div style={{ margin: "8px 0" }}>
      <button disabled={!player} onClick={() => onOpen(player)}
        style={{ background: "none", border: "none", color: "white", fontSize: 16, cursor: player ? "pointer" : "default", display: "inline-flex", alignItems: "center", gap: 10 }}>
        <Avatar profile={player} size={40} />
        {player ? `${player.username} (${player.elo})` : "Waiting..."}
        <span style={{ color: "#aaa" }}>{side}</span>
      </button>
    </div>
  );
}

const btn = { background: "#81b64c", color: "white", border: "none", padding: 12, borderRadius: 7, cursor: "pointer", fontSize: 16, margin: 5 };

async function call(body) {
  const { data, error } = await supabase.functions.invoke("chess", { body });
  if (!error) return data.game;
  const info = await error.context?.json?.().catch(() => null);
  throw new Error(info?.error || error.message);
}

export default function Online({ userId, onExit }) {
  const [gameId, setGameId] = useState(() => new URLSearchParams(window.location.search).get("game"));
  const [game, setGame] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [players, setPlayers] = useState({});
  const [viewing, setViewing] = useState(null);
  const white = game?.white;
  const black = game?.black;

  useEffect(() => {
    const ids = [white, black].filter(Boolean);
    if (!ids.length) return;
    let active = true;
    supabase.from("profiles").select("*").in("id", ids).then(({ data, error }) => {
      if (error) return console.error("Player loading error:", error.message);
      if (active) setPlayers(Object.fromEntries(data.map(p => [p.id, p])));
    });
    return () => { active = false; };
  }, [white, black]);

  useEffect(() => {
    if (!gameId) return;
    let active = true;
    let channel;
    // Only accept rows that are at least as new as the one on screen
    const show = row => active && setGame(old =>
      old && (row.pgn.length < old.pgn.length || (old.black && !row.black)) ? old : row);

    call({ action: "join", gameId }).then(row => {
      if (!active) return;
      show(row);
      channel = supabase.channel("game-" + gameId)
        .on("postgres_changes",
          { event: "UPDATE", schema: "public", table: "games", filter: "id=eq." + gameId },
          payload => show(payload.new))
        .subscribe(async status => {
          if (status !== "SUBSCRIBED") return;
          const { data } = await supabase.from("games").select("*").eq("id", gameId).single();
          if (data) show(data);
        });
    }).catch(e => active && setError(e.message));

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, [gameId]);

  async function createGame() {
    try {
      const row = await call({ action: "create" });
      window.history.replaceState(window.history.state, "", "?game=" + row.id);
      setGameId(row.id);
    } catch (e) {
      setError(e.message);
    }
  }

  function leave() {
    window.history.replaceState(window.history.state, "", window.location.pathname);
    onExit();
  }

  const chess = new Chess();
  if (game?.pgn) chess.loadPgn(game.pgn);
  useMoveSound(chess);
  useSlide(chess);
  const color = game?.white === userId ? "w" : "b";
  const myTurn = game?.status === "active" && chess.turn() === color;
  const targets = selected ? chess.moves({ square: selected, verbose: true }).map(m => m.to) : [];

  const [premove, setPremove] = useState(null);
  const playing = game?.status === "active";

  async function send(from, to) {
    setError("");
    try {
      setGame(await call({ action: "move", gameId, from, to }));
    } catch (e) {
      setError(e.message);
    }
  }

  // Plays the premove once it is your turn, if it is legal by then
  useEffect(() => {
    if (!premove || !myTurn) return;
    const to = castleTarget(chess, premove.from, premove.to);
    setPremove(null);
    if (chess.moves({ square: premove.from, verbose: true }).some(m => m.to === to)) send(premove.from, to);
  }, [premove, myTurn]);

  async function click(square) {
    if (!playing) return;
    if (!myTurn) {
      setPremove(null);
      if (!premove && premoveTargets(chess, selected).includes(square)) {
        setPremove({ from: selected, to: square });
        setSelected(null);
      } else setSelected(chess.get(square)?.color === color ? square : null);
      return;
    }
    const to = castleTarget(chess, selected, square);
    if (targets.includes(to)) {
      setSelected(null);
      send(selected, to);
    } else {
      setSelected(chess.get(square)?.color === color ? square : null);
    }
  }

  let cells = chess.board().flatMap((row, r) =>
    row.map((piece, c) => ({ piece, square: "abcdefgh"[c] + (8 - r), light: (r + c) % 2 === 0 })));
  if (color === "b") cells = cells.reverse();

  const mine = { player: players[color === "w" ? white : black], side: color === "w" ? "White" : "Black" };
  const theirs = { player: players[color === "w" ? black : white], side: color === "w" ? "Black" : "White" };

  return (
    <div style={{ minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 20, textAlign: "center" }}>
      <div style={{ display: "flex", marginBottom: 12 }}><Logo onHome={leave} /></div>
      {error && <p style={{ color: "#f0c674" }}>{error}</p>}
      {!gameId && <button style={btn} onClick={createGame}>Create game</button>}
      {game && (
        <>
          <p>
            {game.status === "waiting" ? "Waiting for your friend..."
              : game.result || (myTurn ? "Your turn" : "Friend's turn")}
            {" "}(you are {color === "w" ? "White" : "Black"})
          </p>
          {game.status === "waiting" && (
            <button style={btn} onClick={() => navigator.clipboard.writeText(window.location.href)}>Copy invite link</button>
          )}
          <PlayerBar {...theirs} onOpen={setViewing} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(8, min(calc((100vw - 64px) / 8), 11vh, 90px))", justifyContent: "center" }}>
            {cells.map(({ piece, square, light }, index) => {
              const ghost = playing && premove?.to === square;
              const shown = ghost ? chess.get(premove.from) : playing && premove?.from === square ? null : piece;
              const dot = myTurn ? targets.includes(square) : playing && premoveTargets(chess, selected).includes(square);
              return (
              <div key={square} className="cg-wrap" {...squareProps(square, click, playing && piece?.color === color)} style={{
                height: "min(calc((100vw - 64px) / 8), 11vh, 90px)", display: "flex", justifyContent: "center", alignItems: "center",
                position: "relative", cursor: "pointer", touchAction: "none", userSelect: "none",
                background: wood(light, selected === square),
                color: piece?.color === "w" ? "#fff" : "#111",
                textShadow: piece?.color === "w" ? "1px 2px 3px #333" : "none"
              }}>
                <Square gray={ghost} piece={shown} square={square} index={index} light={light} dot={dot} />
              </div>
              );
            })}
          </div>
          <PlayerBar {...mine} onOpen={setViewing} />
        </>
      )}
      {viewing && <PlayerProfile player={viewing} onClose={() => setViewing(null)} />}
      <button style={{ ...btn, background: "#343a40", marginTop: 20 }} onClick={leave}>Back</button>
    </div>
  );
}
