import { createElement } from "react";
import { setDragged } from "./slide";
import { PIECES, THEMES, getPref } from "./prefs";

// Piece art: the openly licensed "cburnett" set, as packaged with chessground (GPL-3.0)
const PIECE_CSS = "https://cdn.jsdelivr.net/npm/chessground@9.2.1/assets/chessground.cburnett.css";
const names = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };

// Last move: a faint square where the piece left, a stronger one where it landed
const LAST = { from: ["#d8c36a", "#a98f45"], to: ["#c9b13c", "#b59a2c"] };
export const lastSide = (move, square) => move?.to === square ? "to" : move?.from === square ? "from" : null;

export function wood(light, selected, last) {
  if (selected) return "#baca44";
  if (last) return LAST[last][light ? 0 : 1];
  const theme = THEMES[getPref("theme")] ?? THEMES.wood;
  const colour = theme.colours[light ? 0 : 1];
  // "fixed" makes each square show a different part of the grain
  return theme.picture ? `url(/wood-${light ? "light" : "dark"}.jpg) fixed, ${colour}` : colour;
}

// Contents of one square: piece plus the edge coordinates. index is the position on screen.
export default function Square({ piece, square, index, light, dot, gray }) {
  const theme = THEMES[getPref("theme")] ?? THEMES.wood;
  const tone = PIECES[getPref("pieces")] ?? PIECES.ivory;
  const bold = getPref("boldHints");
  const label = { position: "absolute", fontSize: getPref("bigCoords") ? "min(3.6vw, 20px)" : "min(2.6vw, 15px)", lineHeight: 1, fontWeight: "bold", color: theme.picture ? (light ? "#8c5f3b" : "#ead3a8") : theme.colours[light ? 1 : 0], pointerEvents: "none" };
  if (!getPref("legal")) dot = false;
  return (
    <>
      <link rel="stylesheet" href={PIECE_CSS} precedence="default" />
      {piece && createElement("piece", {
        className: `${names[piece.type]} ${piece.color === "w" ? "white" : "black"}`,
        role: "img",
        "aria-label": `${piece.color === "w" ? "white" : "black"} ${names[piece.type]}`,
        style: {
          width: "100%", height: "100%", backgroundSize: "cover", pointerEvents: "none",
          filter: gray ? "grayscale(1) opacity(0.6)" : piece.color === "w" ? tone.white : tone.black
        }
      })}
      {/* A piece that can be captured gets a ring, an empty square gets a dot */}
      {dot && piece && <span data-hint="capture" style={{ position: "absolute", inset: 0, borderRadius: "50%", border: bold ? "6px solid #0a7cff" : "5px solid #0007", boxSizing: "border-box", zIndex: 1, pointerEvents: "none" }} />}
      {dot && !piece && <span style={{ position: "absolute", top: "36%", left: "36%", width: "28%", height: "28%", borderRadius: "50%", background: bold ? "#0a7cff" : "#0006", zIndex: 1, pointerEvents: "none" }} />}
      {getPref("coords") && index % 8 === 0 && <span style={{ ...label, top: 3, left: 3 }}>{square[1]}</span>}
      {getPref("coords") && index >= 56 && <span style={{ ...label, bottom: 3, right: 3 }}>{square[0]}</span>}
    </>
  );
}

// Clicking and dragging. The drop calls the newest click handler, so it sees the selected piece.
let latest;
export function squareProps(square, click, canDrag) {
  latest = click;
  return {
    "data-square": square,
    onPointerDown(e) {
      if (e.button !== 0) return;
      e.preventDefault();
      setDragged(null);
      click(square);
      const piece = e.currentTarget.querySelector("piece");
      if (!canDrag || !piece) return;
      // A faded copy stays behind on the starting square
      const phantom = piece.cloneNode();
      phantom.setAttribute("aria-hidden", "true");
      Object.assign(phantom.style, { position: "absolute", inset: 0, opacity: 0.4 });
      piece.before(phantom);
      // Measured before the piece moves, so its centre can follow the cursor
      const box = piece.getBoundingClientRect();
      const move = m => {
        piece.style.transform = `translate(${m.clientX - box.left - box.width / 2}px, ${m.clientY - box.top - box.height / 2}px)`;
        piece.style.position = "relative";
        piece.style.zIndex = 10;
      };
      move(e);
      const end = up => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
        piece.style.transform = piece.style.position = piece.style.zIndex = "";
        phantom.remove();
        if (up.type !== "pointerup") return;
        const to = document.elementFromPoint(up.clientX, up.clientY)?.closest("[data-square]")?.dataset.square;
        if (to && to !== square) {
          setDragged(square);
          latest(to);
        }
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    }
  };
}

// Lets you castle by dropping the king on the rook as well as two squares over
export function castleTarget(chess, from, to) {
  const a = from && chess.get(from), b = chess.get(to);
  if (a?.type !== "k" || b?.type !== "r" || a.color !== b.color) return to;
  return (to[0] === "h" ? "g" : to[0] === "a" ? "c" : to[0]) + to[1];
}
