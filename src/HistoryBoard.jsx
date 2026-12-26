import { Chess } from "chess.js";
import Square, { wood } from "./Square";

// The latest position of a game, from your side, with the last move highlighted
export default function HistoryBoard({ pgn, flip }) {
  const game = new Chess();
  try { game.loadPgn(pgn || ""); } catch { return null; }
  const last = game.history({ verbose: true }).at(-1);
  const cells = game.board().flatMap((row, r) =>
    row.map((piece, c) => ({ piece, square: "abcdefgh"[c] + (8 - r), light: (r + c) % 2 === 0 })));
  if (flip) cells.reverse();
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", width: "100%", maxWidth: 240, aspectRatio: "1", margin: "10px auto 0" }}>
      {cells.map(({ piece, square, light }) => (
        <div key={square} className="cg-wrap" style={{ display: "flex", position: "relative", width: "100%", aspectRatio: "1", minWidth: 0, background: wood(light, last?.from === square || last?.to === square) }}>
          <Square piece={piece} square="" index={-1} />
        </div>
      ))}
    </div>
  );
}
