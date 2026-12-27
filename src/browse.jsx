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
  return { view, past, live: () => setPly(null), at: past ? ply : length, goTo: n => setPly(n >= length ? null : n) };
}

const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen" };
const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// The pieces one side has taken, and how far ahead in material it is
export function Captured({ chess, color }) {
  const taken = chess.history({ verbose: true }).filter(m => m.color === color && m.captured).map(m => m.captured)
    .sort((a, b) => VALUES[a] - VALUES[b]);
  const lead = chess.board().flat().reduce((sum, p) => p ? sum + (p.color === color ? 1 : -1) * VALUES[p.type] : sum, 0);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-start", gap: 2, minHeight: 28, margin: "4px 0" }}>
      {taken.map((type, i) => (
        // Pieces of the same kind overlap a little
        <span key={i} className="cg-wrap" style={{ width: 20, height: 20, display: "inline-block", marginLeft: type === taken[i - 1] ? -9 : 0 }}>
          {/* The captured side's own colour, slightly faded. Black pieces get a light edge to show on the dark page */}
          <piece className={`${NAMES[type]} ${color === "w" ? "black" : "white"}`} style={{ display: "block", width: "100%", height: "100%", backgroundSize: "cover", filter: color === "w" ? "drop-shadow(0 0 1px #ddd) drop-shadow(0 0 1px #aaa)" : "none", opacity: 0.75 }} />
        </span>
      ))}
      {lead > 0 && <span style={{ marginLeft: 6, color: "#999", fontSize: 14 }}>+{lead}</span>}
    </div>
  );
}
