import { useEffect, useState } from "react";
import ResignButton from "./ResignButton";
import { getPref } from "./prefs";

// The buttons under an online game: draw offer and resign while playing, review and rematch afterwards
const css = `
.ga { margin: 14px auto 0; max-width: 360px; min-height: 108px; }
.ga-row { display: flex; gap: 10px; justify-content: center; align-items: center; }
.ga-row > * { flex: 1; }
.ga button.ga-btn { height: 48px; border-radius: 11px; border: 1px solid #46525b; background: #2a3238; color: white; font-size: 15px; font-weight: bold; cursor: pointer; box-shadow: 0 3px 0 #0b0d0e; }
.ga button.ga-go { background: #81b64c; border-color: #81b64c; }
.ga button.ga-btn:disabled { opacity: 0.5; cursor: default; }
.ga-card { background: #1c2023; border: 1px solid #46525b; border-radius: 12px; padding: 12px; }
.ga-card p { margin: 0 0 10px; font-weight: bold; }
.ga-note { color: #aaa; font-size: 13px; margin: 8px 0 0; }
`;

const resignStyle = { width: "100%", height: 48, padding: 0, background: "#2a3238", border: "1px solid #46525b", borderRadius: 11, fontSize: 15, fontWeight: "bold", boxShadow: "0 3px 0 #0b0d0e" };

export default function GameActions({ game, chess, userId, color, now, onAction, onResign, onReview, onOpenRematch }) {
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState(false);
  const [, tick] = useState(0);
  const act = async action => {
    setBusy(true);
    if (action === "rematch") setAsked(true);
    if (action === "clearRematch") setAsked(false);
    await onAction(action);
    setBusy(false);
  };
  useEffect(() => setAsked(false), [game.id]);

  const offerAge = game.rematch_offer ? now() - Date.parse(game.rematch_offer_at) : Infinity;
  const live = offerAge < 60000;
  // Redraws when the rematch offer runs out
  useEffect(() => {
    if (!live) return;
    const id = setTimeout(() => tick(n => n + 1), 60500 - offerAge);
    return () => clearTimeout(id);
  }, [live, game.rematch_offer_at]);

  // Offers you have switched off in Settings are declined for you
  const unwantedDraw = !getPref("draws") && game.status === "active" && !!game.draw_offer && game.draw_offer !== userId;
  const unwantedRematch = !getPref("rematches") && game.status === "finished" && live && game.rematch_offer !== userId && !game.rematch_id;
  useEffect(() => { if (unwantedDraw) onAction("declineDraw"); }, [unwantedDraw]);
  useEffect(() => { if (unwantedRematch) onAction("clearRematch"); }, [unwantedRematch]);

  const button = (label, onClick, go, disabled) => (
    <button className={go ? "ga-btn ga-go" : "ga-btn"} disabled={busy || disabled} onClick={onClick}>{label}</button>
  );
  const card = (title, ...buttons) => (
    <div className="ga-card" role="status"><p>{title}</p><div className="ga-row">{buttons}</div></div>
  );

  let content = null;
  if (game.status === "active") {
    const mine = game.draw_offer === userId;
    const theirs = !!game.draw_offer && !mine;
    const ply = game[color === "w" ? "white_draw_ply" : "black_draw_ply"];
    const waited = ply == null || chess.history({ verbose: true }).slice(ply).some(m => m.color === color);
    content = theirs
      ? card("Your opponent offers a draw",
          <span key="a">{button("Accept", () => act("acceptDraw"), true)}</span>,
          <span key="d">{button("Decline", () => act("declineDraw"))}</span>)
      : <>
          <div className="ga-row">
            {button(mine ? "Draw offered" : "½ Offer draw", () => act("offerDraw"), false, mine || !waited)}
            <div><ResignButton style={resignStyle} onResign={onResign} /></div>
          </div>
          {!mine && !waited && <p className="ga-note">You can offer again after your next move.</p>}
        </>;
  } else if (game.status === "finished") {
    const review = game.pgn ? button("Review game", onReview, true) : null;
    const theirs = live && game.rematch_offer !== userId;
    const mine = live && game.rematch_offer === userId;
    if (game.rematch_id) {
      content = <div className="ga-row">{review}{button("Go to rematch", onOpenRematch)}</div>;
    } else if (theirs) {
      content = <>
        {card("Your opponent wants a rematch",
          <span key="a">{button("Accept", () => act("acceptRematch"), true)}</span>,
          <span key="d">{button("Decline", () => act("clearRematch"))}</span>)}
        {review && <div className="ga-row" style={{ marginTop: 10 }}>{review}</div>}
      </>;
    } else {
      content = <>
        <div className="ga-row">
          {review}
          {game.black && (mine ? button("Cancel rematch", () => act("clearRematch")) : button("↻ Rematch", () => act("rematch")))}
        </div>
        {mine && <p className="ga-note" role="status">Waiting for your opponent…</p>}
        {asked && !mine && !busy && <p className="ga-note" role="status">Rematch not accepted.</p>}
      </>;
    }
  }
  return <div className="ga"><style>{css}</style>{content}</div>;
}
