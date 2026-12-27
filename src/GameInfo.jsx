import { useEffect, useRef } from "react";

const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// Material balance and the move list beside the board
export default function GameInfo({ chess, color, playing, at, onPick }) {
  // Counted from the board, so promotions are included
  const diff = chess.board().flat().reduce((sum, p) => p ? sum + (p.color === color ? 1 : -1) * VALUES[p.type] : sum, 0);
  const moves = chess.history();
  const list = useRef(null);

  // Keeps the newest move in view without scrolling the page
  useEffect(() => { list.current.scrollTop = list.current.scrollHeight; }, [moves.length]);

  // Click a move to see the board as it was after it
  const cell = (san, ply) => san ? (
    <button onClick={() => onPick(ply)} aria-current={at === ply || undefined}
      style={{ background: at === ply ? "#4b4a46" : "none", border: "none", borderRadius: 4, color: "inherit", font: "inherit", textAlign: "left", padding: "2px 6px", cursor: "pointer" }}>{san}</button>
  ) : <span />;

  return (
    <div style={{ width: 240, maxWidth: "100%", background: "#262522", borderRadius: 10, padding: 12, boxSizing: "border-box" }}>
      {playing && (
        <div role="status" style={{ padding: 10, borderRadius: 8, marginBottom: 10, fontWeight: "bold", fontSize: 18, background: chess.turn() === color ? "#81b64c" : "#3c3b39" }}>
          {chess.turn() === color ? "Your turn" : "Opponent’s turn"}
        </div>
      )}
      <div style={{ fontWeight: "bold", marginBottom: 10, color: diff > 0 ? "#81b64c" : diff < 0 ? "#ff8a80" : "#aaa" }}>
        {diff > 0 ? `You are up +${diff}` : diff < 0 ? `You are down ${-diff}` : "Material is even"}
      </div>
      <div ref={list} style={{ maxHeight: 360, overflowY: "auto", textAlign: "left" }}>
        {moves.length === 0 && <div style={{ color: "#aaa" }}>No moves yet</div>}
        {moves.map((move, i) => i % 2 ? null : (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "36px 1fr 1fr", padding: "4px 0" }}>
            <span style={{ color: "#aaa" }}>{i / 2 + 1}.</span>
            {cell(move, i + 1)}
            {cell(moves[i + 1], i + 2)}
          </div>
        ))}
      </div>
    </div>
  );
}
