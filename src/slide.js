import { useEffect, useLayoutEffect, useRef } from "react";
import { clearMarks } from "./marks";
import { getPref } from "./prefs";

export const SPEEDS = [["Off", 0], ["Fast", 200], ["Normal", 500], ["Slow", 900], ["Very slow", 1500]];
const KEY = "1chess-move-speed";

export function getSpeed() {
  if (getPref("calm")) return 0;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved !== null && SPEEDS.some(([, ms]) => ms === Number(saved))) return Number(saved);
  } catch {}
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500;
}

export function setSpeed(ms) {
  try {
    localStorage.setItem(KEY, String(ms));
  } catch {}
}

// A dragged piece is already where it was dropped, so it must not slide again
let dragged = null;
export function setDragged(square) {
  dragged = square;
}

function slide(from, to, duration) {
  const start = document.querySelector(`[data-square="${from}"]`);
  const end = document.querySelector(`[data-square="${to}"]`);
  const piece = end?.querySelector("piece");
  if (!start || !piece) return;
  const a = start.getBoundingClientRect(), b = end.getBoundingClientRect();
  piece.style.position = "relative";
  piece.animate(
    [{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)`, zIndex: 20 }, { transform: "none", zIndex: 20 }],
    { duration, easing: "ease-in-out" }
  );
}

// Slides the piece each time one new move appears (not on undo, new game or loading)
export function useSlide(chess) {
  const count = chess.history().length;
  const before = useRef(null);
  // Arrows and highlights go away after a move, or when leaving the board
  useEffect(() => clearMarks, [count]);
  useLayoutEffect(() => {
    const previous = before.current;
    before.current = count;
    if (previous === null || count !== previous + 1) return;
    const move = chess.history({ verbose: true }).at(-1);
    if (move.from === dragged) {
      dragged = null;
      return;
    }
    const duration = getSpeed();
    if (!duration) return;
    slide(move.from, move.to, duration);
    // Castling moves the rook too
    const rank = move.from[1];
    if (move.flags.includes("k")) slide("h" + rank, "f" + rank, duration);
    if (move.flags.includes("q")) slide("a" + rank, "d" + rank, duration);
  }, [count]);
}
