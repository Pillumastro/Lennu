import { createElement, useEffect, useRef, useState } from "react";
import { getPref } from "./prefs";
import "./promotion.css";

const CHOICES = { q: "queen", r: "rook", b: "bishop", n: "knight" };

export const isPromotion = (chess, from, to) =>
  !!from && chess.moves({ square: from, verbose: true }).some(m => m.to === to && m.promotion);

// Remembers a promotion that is waiting for a choice. "position" is the current FEN,
// or "" when no move may be made. If it changes (undo, resign, time out, stepping
// through moves), the waiting move is thrown away.
export function usePromotion(position) {
  const [pending, setPending] = useState(null);
  const current = pending && pending.position === position ? pending : null;
  useEffect(() => { if (pending && !current) setPending(null); }, [pending, current]);
  const ask = (from, to) => setPending({ from, to, position });
  const cancel = () => setPending(null);
  return [current, ask, cancel];
}

// Must be placed inside the board grid, which needs position: relative.
export default function PromotionPicker({ chess, move, flipped, onPick, onCancel }) {
  useEffect(() => {
    const onKey = e => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // "Always promote to a queen" picks at once, and only once
  const auto = getPref("autoQueen"), picked = useRef(false);
  useEffect(() => {
    if (!auto || picked.current) return;
    picked.current = true;
    onPick("q");
  }, []);
  if (auto) return null;

  const colour = chess.get(move.from).color === "w" ? "white" : "black";
  const file = "abcdefgh".indexOf(move.to[0]);
  const column = flipped ? 7 - file : file;
  const atTop = (move.to[1] === "8") !== !!flipped;
  // Beside the promotion square, on whichever side stays on the board
  const beside = column < 7 ? column + 1 : column - 1;
  // Queen is always the choice level with the promotion square
  const order = atTop ? ["q", "r", "b", "n"] : ["n", "b", "r", "q"];

  return (
    <>
      {/* Covers the whole page, so nothing else can be clicked while choosing */}
      <div className="promo-shade" onClick={onCancel} onContextMenu={e => e.preventDefault()} />
      <div className="promo" role="dialog" aria-label="Choose a piece for promotion"
        style={{ left: `${beside * 12.5}%`, [atTop ? "top" : "bottom"]: 0 }}>
        {order.map(p => (
          <button key={p} type="button" className="promo-choice cg-wrap" title={CHOICES[p]}
            aria-label={`Promote to ${CHOICES[p]}`} onClick={() => onPick(p)}>
            {createElement("piece", { className: `${CHOICES[p]} ${colour}` })}
          </button>
        ))}
      </div>
    </>
  );
}
