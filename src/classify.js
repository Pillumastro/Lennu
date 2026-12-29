import { Chess } from "chess.js";

export const KINDS = {
  Book: ["B", "#a88865"],
  Brilliant: ["!!", "#2dffe3"], Great: ["!", "#4c9be8"], Best: ["★", "#5fa832"], Excellent: ["✓", "#81b64c"],
  Good: ["✓", "#7d9b76"], Inaccuracy: ["?!", "#fff03d"], Mistake: ["?", "#ffae2b"], Blunder: ["??", "#ff4d6d"]
};
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

// White's chance of winning, from 0 to 1
export const chance = e => e.win ?? (e.mate != null ? (e.mate > 0 ? 1 : 0) : 1 / (1 + Math.exp(-e.cp / 250)));

// Material the side to move can win by capturing on one square
export function exchange(game, square) {
  const takes = game.moves({ verbose: true }).filter(m => m.to === square && m.captured);
  if (!takes.length) return 0;
  const m = takes.sort((a, b) => VALUE[a.piece] - VALUE[b.piece])[0];
  game.move(m);
  const gain = VALUE[m.captured] - exchange(game, square);
  game.undo();
  return Math.max(0, gain);
}

// move: chess.js verbose move. before/after: engine results for the positions around it
export function classify(move, before, after) {
  if (!before || !after) return null;
  const side = move.color === "w" ? 1 : -1;
  const mine = e => side === 1 ? chance(e) : 1 - chance(e);
  const lost = mine(before) - mine(after);
  const best = move.lan === before.best;
  if (best || lost < 0.02) {
    const sacrificed = exchange(new Chess(move.after), move.to) - (VALUE[move.captured] ?? 0);
    if (move.piece !== "p" && !move.promotion && sacrificed >= 2 && mine(after) >= 0.45 && mine(before) <= 0.95) return "Brilliant";
  }
  if (best) {
    const onlyGood = before.second && mine(before) - mine(before.second) >= 0.15;
    return onlyGood && !move.captured ? "Great" : "Best";
  }
  return lost < 0.02 ? "Excellent" : lost < 0.05 ? "Good" : lost < 0.1 ? "Inaccuracy" : lost < 0.2 ? "Mistake" : "Blunder";
}
