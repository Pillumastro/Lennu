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

// Net material for the player after their move and the engine's best line:
// two moves each, then on until the captures stop
export function netMaterial(move, line = []) {
  const game = new Chess(move.after);
  const worth = m => (VALUE[m.captured] ?? 0) + (m.promotion ? VALUE[m.promotion] - 1 : 0);
  let net = worth(move), last = move.to;
  for (let i = 0; i < line.length; i++) {
    const lan = line[i];
    const next = game.moves({ verbose: true }).find(m => m.lan === lan);
    if (!next || (i >= 4 && !next.captured)) break;
    game.move(next);
    net += next.color === move.color ? worth(next) : -worth(next);
    last = next.to;
  }
  const pending = exchange(game, last);
  return net + (game.turn() === move.color ? pending : -pending);
}

// move: chess.js verbose move. before/after: engine results for the positions around it
export function classify(move, before, after) {
  if (!before || !after) return null;
  const side = move.color === "w" ? 1 : -1;
  const mine = e => side === 1 ? chance(e) : 1 - chance(e);
  const lost = mine(before) - mine(after);
  const best = move.lan === before.best;
  // Walking into a forced mate that wasn't there before is always a blunder
  if (!best && after.mate * side < 0 && !(before.mate * side < 0)) return "Blunder";
  if (best || lost < 0.02) {
    const sacrificed = exchange(new Chess(move.after), move.to) - (VALUE[move.captured] ?? 0);
    if (move.piece !== "p" && !move.promotion && sacrificed >= 2 && mine(after) >= 0.45 && mine(before) <= 0.95) return "Brilliant";
  }
  if (best) {
    const onlyGood = before.second && mine(before) - mine(before.second) >= 0.15;
    return onlyGood && !move.captured ? "Great" : "Best";
  }
  return lost < 0.02 ? "Excellent" : lost < 0.05 ? "Good" : lost < 0.1 ? "Inaccuracy" : lost < 0.2 || netMaterial(move, after.pv) >= 0 ? "Mistake" : "Blunder";
}
