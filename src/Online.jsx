import { OpeningName } from "./Openings";
import GameShell from "./GameShell";
import PlayerTags from "./PlayerTags";
import Review from "./Review";
import GameActions from "./GameActions";
import RatingStake from "./RatingStake";
import { useState, useEffect, useRef, useMemo } from "react";
import { Chess } from "chess.js";
import { useMoveSound, warnSound, premoveSound } from "./sounds";
import { getPref } from "./prefs";
import { useSlide } from "./slide";
import { premoveTargets, premoved } from "./premove";
import Square, { wood, squareProps, castleTarget, lastSide } from "./Square";
import PromotionPicker, { usePromotion, isPromotion } from "./PromotionPicker";
import { supabase } from "./supabase";
import Avatar from "./Avatar";
import Flag from "./Flag";
import TimePicker from "./TimePicker";
import GameInfo from "./GameInfo";
import { useBrowse, Captured } from "./browse";
import PlayerProfile from "./PlayerProfile";

// Difference between the server's clock and this device's clock
let skew = 0;

function clockText(ms) {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  if (s >= 86400) return `${Math.floor(s / 86400)}d ${Math.floor(s % 86400 / 3600)}h`;
  const two = n => String(n).padStart(2, "0");
  return (s >= 3600 ? Math.floor(s / 3600) + ":" + two(Math.floor(s % 3600 / 60)) : Math.floor(s / 60)) + ":" + two(s % 60);
}

function PlayerBar({ player, side, onOpen, time, turn }) {
  const low = getPref("lowTime") && turn && time != null && time < 20000;
  return (
    <div style={{ margin: "8px 0" }}>
      <button disabled={!player} onClick={() => onOpen(player)}
        style={{ background: "none", border: "none", color: "white", fontSize: 16, cursor: player ? "pointer" : "default", display: "inline-flex", alignItems: "center", gap: 10 }}>
        <Avatar profile={player} size={40} />
        {player ? getPref("ratings") ? `${player.username} (${player.elo})` : player.username : side ? "Waiting..." : "Opponent"}
        {player && <PlayerTags id={player.id} />}
        <Flag code={player?.country} id={player?.id} />
        <span style={{ color: "#aaa" }}>{side}</span>
      </button>
      {time != null && <span style={{ marginLeft: 8, padding: "6px 12px", borderRadius: 6, background: low ? "#d0433b" : turn ? "#81b64c" : "#343a40", fontSize: 20, fontWeight: "bold" }}>{clockText(time)}</span>}
    </div>
  );
}

const btn = { background: "#81b64c", color: "white", border: "none", padding: 12, borderRadius: 7, cursor: "pointer", fontSize: 16, margin: 5 };

async function call(body) {
  const { data, error } = await supabase.functions.invoke("chess", { body });
  if (!error) {
    if (data.now) skew = data.now - Date.now();
    return data.game;
  }
  const info = await error.context?.json?.().catch(() => null);
  throw new Error(info?.error || error.message);
}

export default function Online({ userId, onExit, menu }) {
  const [gameId, setGameId] = useState(() => new URLSearchParams(window.location.search).get("game"));
  const [game, setGame] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [players, setPlayers] = useState({});
  const [viewing, setViewing] = useState(null);
  const white = game?.white;
  const black = game?.black;

  useEffect(() => {
    const ids = [userId, white, black].filter(Boolean);
    let active = true;
    supabase.from("profiles").select("*").in("id", ids).then(({ data, error }) => {
      if (error) return console.error("Player loading error:", error.message);
      if (active) setPlayers(Object.fromEntries(data.map(p => [p.id, p])));
    });
    return () => { active = false; };
  }, [userId, white, black]);

  useEffect(() => {
    if (!gameId) return;
    let active = true;
    let channel;
    // Only accept rows that are at least as new as the one on screen
    const show = row => active && setGame(old =>
      old && (row.pgn.length < old.pgn.length || (old.status === "finished" && row.status !== "finished") || (old.black && !row.black)) ? old : row);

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

  const [busy, setBusy] = useState(false);
  async function createGame(time) {
    setBusy(true);
    setError("");
    try {
      const row = await call({ action: "create", ...time });
      window.history.replaceState(window.history.state, "", "?game=" + row.id);
      setGameId(row.id);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }

  // Tidies up before leaving the game screen
  function quit() {
    if (game?.status === "finished" && game.rematch_offer === userId) call({ action: "clearRematch", gameId }).catch(() => {});
    if (game?.status === "waiting" && game.matchmaking) call({ action: "cancel", gameId }).catch(() => {});
    window.history.replaceState(window.history.state, "", window.location.pathname);
  }
  function leave() {
    quit();
    onExit();
  }

  // Rebuilt only when the moves change, not on every clock tick
  const chess = useMemo(() => {
    const next = new Chess();
    if (game?.pgn) next.loadPgn(game.pgn);
    return next;
  }, [game?.pgn]);
  const color = game && game.white !== userId ? "b" : "w";
  const myTurn = game?.status === "active" && chess.turn() === color;
  const targets = selected ? chess.moves({ square: selected, verbose: true }).map(m => m.to) : [];

  const [queue, setQueue] = useState([]); // premoves, played one per turn
  const virtual = premoved(chess, queue);
  const [pending, setPending] = useState(null); // a move waiting for "Confirm move"
  const playing = game?.status === "active";
  const [promotion, askPromotion, cancelPromotion] = usePromotion(myTurn ? chess.fen() : "");

  // Ticks the clocks and asks the server to end the game when one runs out
  const timed = playing && !!game.turn_started_at;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!timed) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [timed]);
  const timeLeft = c => {
    if (!game?.base_seconds) return null;
    const ms = c === "w" ? game.white_ms : game.black_ms;
    return timed && chess.turn() === c ? ms - Math.max(0, now + skew - Date.parse(game.turn_started_at)) : ms;
  };
  const flagged = timed && timeLeft(chess.turn()) <= 0;
  // One warning sound when your own clock drops under 20 seconds
  const hurry = timed && myTurn && !!game.base_seconds && timeLeft(color) < 20000;
  useEffect(() => { if (hurry && getPref("lowTime")) warnSound(); }, [hurry]);
  // A waiting move is dropped if the position or the game changes
  useEffect(() => setPending(null), [game?.pgn, game?.status, gameId]);
  useEffect(() => {
    if (!flagged) return;
    const flag = () => call({ action: "flag", gameId }).then(setGame).catch(() => {});
    flag();
    const id = setInterval(flag, 2000);
    return () => clearInterval(id);
  }, [flagged, gameId]);

  // While searching for a random opponent, tells the server we are still here
  const searching = game?.status === "waiting" && game.matchmaking && game.white === userId;
  useEffect(() => {
    if (!searching) return;
    let active = true;
    const id = setInterval(() => {
      call({ action: "ping", gameId }).then(row => {
        if (!active) return;
        setGame(row);
        if (row.id !== gameId) {
          window.history.replaceState(window.history.state, "", "?game=" + row.id);
          setGameId(row.id);
        }
      }).catch(() => {});
    }, 3000);
    return () => { active = false; clearInterval(id); };
  }, [searching, gameId]);

  async function resign() {
    setError("");
    try {
      setGame(await call({ action: "resign", gameId }));
      setQueue([]);
      setSelected(null);
    } catch (e) {
      setError(e.message);
    }
  }

  const [reviewing, setReviewing] = useState(false);
  const { view, past: browsing, live, at, goTo } = useBrowse(chess, { gameId, off: reviewing || !!viewing });
  const past = browsing && !promotion;
  const board = past ? view : chess;
  useMoveSound(board);
  useSlide(board);

  // Draw and rematch buttons
  async function offer(action) {
    setError("");
    try {
      const row = await call({ action, gameId });
      setGame(old => (old?.id === row.id ? row : old));
    } catch (e) {
      setError(e.message);
      const { data } = await supabase.from("games").select("*").eq("id", gameId).single();
      if (data) setGame(old => (old?.id === data.id ? data : old));
    }
  }

  function openRematch() {
    const id = game.rematch_id;
    window.history.replaceState(window.history.state, "", "?game=" + id);
    setGame(null);
    setSelected(null);
    setQueue([]);
    setReviewing(false);
    setError("");
    setGameId(id);
  }

  // Moves both players across when a rematch starts while they are here.
  // Opening an old game later just shows a button instead.
  const watching = useRef(null);
  useEffect(() => {
    if (!game) return;
    if (game.status === "active" || (game.status === "finished" && !game.rematch_id)) watching.current = game.id;
    else if (game.rematch_id && watching.current === game.id) openRematch();
  }, [game]);

  async function send(from, to, piece) {
    setError("");
    // Show the move right away, before the server has confirmed it
    const next = new Chess();
    if (game.pgn) next.loadPgn(game.pgn);
    next.move({ from, to, promotion: piece });
    const at = Date.now() + skew;
    const ms = color === "w" ? "white_ms" : "black_ms";
    const clock = game.base_seconds && game.turn_started_at ? {
      [ms]: game.days ? game.days * 86400000 : game[ms] - (at - Date.parse(game.turn_started_at)) + game.increment_seconds * 1000,
      turn_started_at: new Date(at).toISOString()
    } : {};
    setGame({ ...game, pgn: next.pgn(), ...clock });
    try {
      const row = await call({ action: "move", gameId, from, to, promotion: piece });
      // The opponent's reply may already have arrived, so never go backwards
      // (the server's answer always replaces our own guess, even if it is shorter)
      setGame(old => old.pgn !== next.pgn() && row.pgn.length < old.pgn.length ? old : row);
    } catch (e) {
      setError(e.message);
      setQueue([]);
      // The move was refused: go back to what the server has
      const { data } = await supabase.from("games").select("*").eq("id", gameId).single();
      if (data) setGame(data);
    }
  }

  // Sends the move, or holds it until it is confirmed
  const choose = (from, to, piece) => getPref("confirmMove") ? setPending({ from, to, piece }) : send(from, to, piece);

  // Plays the premove once it is your turn, if it is legal by then
  useEffect(() => {
    if (!queue.length || !myTurn || promotion) return;
    const [premove, ...rest] = queue;
    const to = castleTarget(chess, premove.from, premove.to);
    const legal = chess.moves({ square: premove.from, verbose: true }).some(m => m.to === to);
    setQueue(legal ? rest : []); // if one is not possible, the ones after it are dropped
    if (isPromotion(chess, premove.from, to)) askPromotion(premove.from, to); // a premove still lets you choose
    else if (legal) send(premove.from, to);
  }, [queue, myTurn]);

  async function click(square) {
    if (past) return live();
    if (!playing || promotion) return;
    if (pending) return setPending(null);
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
    const to = castleTarget(chess, selected, square);
    if (targets.includes(to)) {
      setSelected(null);
      if (isPromotion(chess, selected, to)) askPromotion(selected, to);
      else choose(selected, to);
    } else {
      setSelected(chess.get(square)?.color === color ? square : null);
    }
  }

  let cells = board.board().flatMap((row, r) =>
    row.map((piece, c) => ({ piece, square: "abcdefgh"[c] + (8 - r), light: (r + c) % 2 === 0 })));
  if (color === "b") cells = cells.reverse();
  const lastMove = board.history({ verbose: true }).at(-1); // once per redraw, not once per square

  const mine = { player: players[userId], side: game ? (color === "w" ? "White" : "Black") : "" };
  const theirs = { player: players[color === "w" ? black : white], side: game ? (color === "w" ? "Black" : "White") : "" };

  if (reviewing) return <Review pgn={game.pgn} color={color} onClose={() => setReviewing(false)} />;

  return (
    <GameShell {...menu} playing={playing} active="online" onSelect={to => { quit(); menu.onSelect(to); }}>
    <div style={{ minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 20, textAlign: "center" }}>
      {error && <p style={{ color: "#f0c674" }}>{error}</p>}
      {(game || !gameId) && (
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 30 }}>
        <div>
          {game && <p>
            {game.status === "waiting" ? (game.matchmaking ? "Searching for an opponent..." : "Waiting for your friend...")
              : game.result || (myTurn ? "Your turn" : "Opponent's turn")}
            {" "}(you are {color === "w" ? "White" : "Black"})
          </p>}
          <OpeningName moves={chess.history()} />
          {game?.status === "waiting" && !game.matchmaking && (
            <button style={btn} onClick={() => navigator.clipboard.writeText(window.location.href)}>Copy invite link</button>
          )}
          <PlayerBar {...theirs} time={timeLeft(color === "w" ? "b" : "w")} turn={playing && !myTurn} onOpen={setViewing} />
          <Captured chess={board} color={color === "w" ? "b" : "w"} />
          {past && <div style={{ margin: "8px 0" }}><button onClick={live} style={{ background: "#f0c674", border: "none", borderRadius: 7, padding: "8px 12px", cursor: "pointer" }}>Viewing an earlier move. Back to current</button></div>}
          <div onContextMenu={e => { e.preventDefault(); setQueue([]); setSelected(null); }} style={{ display: "grid", gridTemplateColumns: "repeat(8, min(calc((100vw - 64px - var(--side, 0px)) / 8), 12vh, 100px))", justifyContent: "center", position: "relative", width: "fit-content", margin: "0 auto" }}>
            {cells.map(({ piece, square, light }, index) => {
              const stacked = !past && playing && queue.length > 0;
              const waits = !past && playing && pending?.to === square;
              const shown = stacked ? virtual.get(square) : waits ? chess.get(pending.from) : !past && playing && pending?.from === square ? null : piece;
              const ghost = waits || (stacked && !!shown && queue.some(m => m.to === square));
              const dot = past ? false : myTurn ? targets.includes(square) : playing && premoveTargets(virtual, selected).includes(square);
              return (
              <div key={square} className="cg-wrap" {...squareProps(square, click, !past && playing && shown?.color === color)} style={{
                height: "min(calc((100vw - 64px - var(--side, 0px)) / 8), 12vh, 100px)", display: "flex", justifyContent: "center", alignItems: "center",
                position: "relative", cursor: "pointer", touchAction: "none", userSelect: "none",
                background: wood(light, (!past && selected === square) || promotion?.from === square || promotion?.to === square, lastSide(lastMove, square)),
                color: piece?.color === "w" ? "#fff" : "#111",
                textShadow: piece?.color === "w" ? "1px 2px 3px #333" : "none"
              }}>
                <Square gray={ghost} piece={shown} square={square} index={index} light={light} dot={dot} />
              </div>
              );
            })}
            {promotion && <PromotionPicker chess={chess} move={promotion} flipped={color === "b"} onCancel={() => { cancelPromotion(); setQueue([]); }}
              onPick={p => { cancelPromotion(); choose(promotion.from, promotion.to, p); }} />}
          </div>
          {pending && <div style={{ marginTop: 8 }}>
            <button style={btn} onClick={() => { setPending(null); send(pending.from, pending.to, pending.piece); }}>Confirm move</button>
            <button style={{ ...btn, background: "#343a40" }} onClick={() => setPending(null)}>Cancel</button>
          </div>}
          <Captured chess={board} color={color} />
          <PlayerBar {...mine} time={timeLeft(color)} turn={myTurn} onOpen={setViewing} />
        </div>
        {game && <div style={{ width: 240, maxWidth: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
          <GameInfo chess={chess} color={color} playing={playing} at={at} onPick={goTo} />
          <RatingStake game={game} userId={userId} color={color} players={players} />
          <GameActions game={game} chess={chess} userId={userId} color={color} now={() => Date.now() + skew}
            onAction={offer} onResign={resign} onReview={() => setReviewing(true)} onOpenRematch={openRematch} />
        </div>}
        {!gameId && <div style={{ width: 320, maxWidth: "100%" }}><TimePicker onStart={createGame} busy={busy} /></div>}
        </div>
      )}
      {viewing && <PlayerProfile player={viewing} noGames={playing} onClose={() => setViewing(null)} />}
      <button style={{ ...btn, background: "#343a40", marginTop: 20 }} onClick={leave}>Back</button>
    </div>
    </GameShell>
  );
}
