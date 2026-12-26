import { createElement } from "react";

// Piece art: the openly licensed "cburnett" set, as packaged with chessground (GPL-3.0)
const PIECE_CSS = "https://cdn.jsdelivr.net/npm/chessground@9.2.1/assets/chessground.cburnett.css";
const names = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };
const grain = "repeating-linear-gradient(93deg, transparent 0 5px, #5a2f0f14 6px 8px, transparent 9px 15px, #fff2 17px, transparent 20px 23px)";

export function wood(light, selected) {
  if (selected) return "#baca44";
  return `${grain}, ${light ? "#d5ae74" : "#8c5f3b"}`;
}

// Contents of one square: piece plus the edge coordinates. index is the position on screen.
export default function Square({ piece, square, index, light }) {
  const label = { position: "absolute", fontSize: "min(2.6vw, 15px)", lineHeight: 1, fontWeight: "bold", color: light ? "#8c5f3b" : "#ead3a8", pointerEvents: "none" };
  return (
    <>
      <link rel="stylesheet" href={PIECE_CSS} precedence="default" />
      {piece && createElement("piece", {
        className: `${names[piece.type]} ${piece.color === "w" ? "white" : "black"}`,
        role: "img",
        "aria-label": `${piece.color === "w" ? "white" : "black"} ${names[piece.type]}`,
        style: {
          width: "100%", height: "100%", backgroundSize: "cover",
          filter: piece.color === "w" ? "sepia(0.25)" : "brightness(1.15) sepia(0.2)"
        }
      })}
      {index % 8 === 0 && <span style={{ ...label, top: 3, left: 3 }}>{square[1]}</span>}
      {index >= 56 && <span style={{ ...label, bottom: 3, right: 3 }}>{square[0]}</span>}
    </>
  );
}
