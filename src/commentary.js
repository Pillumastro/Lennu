import { Chess } from "chess.js";

// What the review coach says about each move. Built from the board itself, so it is instant and never made up.
const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const SQUARES = [..."abcdefgh"].flatMap(f => [1, 2, 3, 4, 5, 6, 7, 8].map(r => f + r));
const CENTRE = ["d4", "e4", "d5", "e5"];

const REACTIONS = {
  Brilliant: ["WOW. What a move!", "Are you kidding me? Brilliant!"],
  Great: ["That is a great find!", "Big moment, and nailed it."],
  Best: ["Spot on, the best move there is.", "Exactly what the position wanted.", "Couldn’t do better than that."],
  Excellent: ["Really nice move.", "Very clean.", "Love to see it."],
  Good: ["Solid stuff.", "A sensible move.", "That works."],
  Book: ["Straight out of the opening book.", "Good old theory.", "A well-known move."]
};

// The most important thing the move does, as a sentence
function idea(move, number) {
  const game = new Chess(move.after), to = move.to, piece = NAMES[move.piece];
  if (game.isCheckmate()) return "Checkmate! That’s the game, folks.";
  if (game.isStalemate()) return "Stalemate! No legal moves, so it’s a draw.";
  if (move.san.startsWith("O-O")) return "Castling! The king gets to safety and a rook joins the party.";
  if (move.promotion) return `The pawn makes it all the way and becomes a ${NAMES[move.promotion]}!`;
  const enemy = move.color === "w" ? "b" : "w";
  const targets = SQUARES.filter(s => {
    const target = game.get(s);
    return target?.color === enemy && target.type !== "k" && game.attackers(s, move.color).includes(to)
      && (VALUE[target.type] > VALUE[move.piece] || !game.attackers(s, enemy).length);
  }).sort((a, b) => VALUE[game.get(b).type] - VALUE[game.get(a).type]);
  const threat = targets[0] ? ` Now the ${NAMES[game.get(targets[0]).type]} on ${targets[0]} is under fire.` : "";
  if (move.captured) return `The ${piece} takes the ${NAMES[move.captured]} on ${to}.${game.isCheck() ? " With check!" : threat}`;
  if (game.isCheck()) return `Check! The king has to deal with this right now.${threat}`;
  if (number <= 12) {
    if (move.piece === "p" && CENTRE.includes(to)) return `A pawn to ${to}, fighting for the centre.${threat}`;
    if (move.piece === "p" && "cf".includes(to[0])) return `The ${to[0]}-pawn chips in to challenge the centre.${threat}`;
    if ("nb".includes(move.piece) && "18".includes(move.from[1]))
      return `The ${piece} jumps into the game and eyes the centre.${threat || " Keep those pieces coming!"}`;
    if (move.piece === "q") return `The queen comes out early. Careful, she can get chased around.${threat}`;
  }
  if (threat) return `The ${piece} goes to ${to}.${threat}`;
  if (move.piece === "k") return "The king takes a step. Keep an eye on his safety.";
  if (move.piece === "p") return `The pawn pushes to ${to}, grabbing some space.`;
  return `The ${piece} heads to ${to}, looking for a better job.`;
}

// reason is the engine-based explanation of a bad move, when there is one
export function comment(move, ply, kind, color, reason) {
  const who = move.color === color ? "" : "Your opponent: ";
  const pick = list => list[ply % list.length];
  if (["Inaccuracy", "Mistake", "Blunder"].includes(kind)) {
    const react = move.color === color
      ? { Inaccuracy: "Hmm, not the sharpest.", Mistake: "Oh no, that one sets you back.", Blunder: "OH NO. That’s a blunder!" }
      : { Inaccuracy: "Your opponent slips a little.", Mistake: "A mistake from your opponent. Your chance!", Blunder: "Your opponent blunders! Punish it!" };
    return `${react[kind]} ${reason}`;
  }
  const praise = kind ? `${pick(REACTIONS[kind])} ` : "";
  return `${praise}${who}${idea(move, Math.ceil(ply / 2))}`;
}
