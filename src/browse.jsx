import { useEffect, useState } from "react";
import { Chess } from "chess.js";

// Left and right arrow keys step through the moves already played
export function useBrowse(chess, { gameId, off }) {
  const moves = chess.history({ verbose: true });
  const length = moves.length;
  const [ply, setPly] = useState(null); // null means the current position

  useEffect(() => setPly(null), [gameId]);
  useEffect(() => {
    if (off) return;
    const onKey = e => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      // Leave the arrows alone when typing or using a slider
      if (!step || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.("input, textarea, select, [role=slider]")) return;
      e.preventDefault();
      setPly(old => {
        const next = Math.max(0, Math.min(length, old ?? length) + step);
        return next >= length ? null : next;
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [length, off]);

  const past = ply !== null && ply < length;
  let view = chess;
  if (past) {
    view = new Chess();
    moves.slice(0, ply).forEach(m => view.move({ from: m.from, to: m.to, promotion: m.promotion }));
  }
  return { view, past, live: () => setPly(null) };
}

const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen" };
const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// The pieces one side has taken, and how far ahead in material it is
export function Captured({ chess, color }) {
  const taken = chess.history({ verbose: true }).filter(m => m.color === color && m.captured).map(m => m.captured)
    .sort((a, b) => VALUES[a] - VALUES[b]);
  const lead = chess.board().flat().reduce((sum, p) => p ? sum + (p.color === color ? 1 : -1) * VALUES[p.type] : sum, 0);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 2, minHeight: 28, margin: "4px 0" }}>
      {taken.map((type, i) => (
        <span key={i} className="cg-wrap" style={{ width: 24, height: 24, display: "inline-block", background: "#8a8f94", borderRadius: 4 }}>
          <piece className={`${NAMES[type]} ${color === "w" ? "black" : "white"}`} style={{ display: "block", width: "100%", height: "100%", backgroundSize: "cover" }} />
        </span>
      ))}
      {lead > 0 && <b style={{ marginLeft: 6, color: "#81b64c" }}>+{lead}</b>}
    </div>
  );
}
