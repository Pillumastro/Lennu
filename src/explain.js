// Turns an opening line into plain-language notes, worked out from the position itself
import { Chess } from "chess.js";

const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const CENTRE = ["d4", "e4", "d5", "e5"];
const HOME = { w: { n: ["b1", "g1"], b: ["c1", "f1"] }, b: { n: ["b8", "g8"], b: ["c8", "f8"] } };
const SQUARES = [..."abcdefgh"].flatMap(f => [..."12345678"].map(r => f + r));

const other = c => (c === "w" ? "b" : "w");
const side = c => (c === "w" ? "White" : "Black");
const list = items => (items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items.at(-1));

// The general plan behind the best-known families
const IDEAS = {
  "Sicilian Defense": "Black fights for d4 from the side with the c-pawn, giving an unbalanced game where both sides can play for a win.",
  "French Defense": "Black builds a solid pawn chain with e6 and d5, then hits White's centre with c5. The light-squared bishop can be hard to free.",
  "Caro-Kann Defense": "Black supports d5 with c6, keeping a sound structure and letting the light-squared bishop out.",
  "Italian Game": "White aims the bishop at f7, Black's weakest point early on, and develops quickly.",
  "Ruy Lopez": "White presses the knight that guards e5 and builds up long-term pressure on Black's centre.",
  "Spanish Game": "White presses the knight that guards e5 and builds up long-term pressure on Black's centre.",
  "Scotch Game": "White opens the centre at once with d4 to get free, active pieces.",
  "King's Gambit": "White offers the f-pawn to take over the centre and open the f-file for an attack.",
  "Queen's Gambit": "White offers the c-pawn to pull Black's d-pawn away from the centre. The pawn can usually be won back.",
  "Queen's Gambit Declined": "Black keeps a firm grip on d5 with e6, accepting a slightly cramped but very solid game.",
  "Queen's Gambit Accepted": "Black takes the c4 pawn and uses the time White spends regaining it to strike back in the centre.",
  "Slav Defense": "Black supports d5 with c6, keeping the light-squared bishop free.",
  "Semi-Slav Defense": "Black combines c6 and e6 for a solid centre that can burst open later.",
  "King's Indian Defense": "Black lets White build a big centre, then attacks it with e5 or c5 and often storms the kingside.",
  "Nimzo-Indian Defense": "Black pins the c3 knight to fight for e4 and may give White doubled pawns.",
  "Queen's Indian Defense": "Black controls e4 from a distance with a bishop on the long diagonal.",
  "Grünfeld Defense": "Black invites White to build a centre and then attacks it with pieces and c5.",
  "English Opening": "White controls d5 from the flank and keeps the centre flexible.",
  "Réti Opening": "White develops first and attacks Black's centre from the side.",
  "Dutch Defense": "Black takes control of e4 with the f-pawn and plays for a kingside attack, at some cost to king safety.",
  "Scandinavian Defense": "Black challenges e4 immediately. The centre opens early, but the queen may come out and lose time.",
  "Alekhine Defense": "Black tempts White's pawns forward so they can be attacked later.",
  "Pirc Defense": "Black lets White take the centre and prepares to hit back with a fianchettoed bishop.",
  "Modern Defense": "Black fianchettoes early and strikes at White's centre later.",
  "London System": "White sets up the same solid shape against most replies, with the bishop on f4.",
  "Vienna Game": "White develops the queen's knight first and keeps the f4 break ready.",
  "Philidor Defense": "Black defends e5 with the d-pawn: solid, but somewhat passive.",
  "Petrov's Defense": "Black counter-attacks e4 instead of defending e5, often leading to a balanced game.",
  "Russian Game": "Black counter-attacks e4 instead of defending e5, often leading to a balanced game.",
  "Four Knights Game": "Both sides develop knights first, usually giving a calm, symmetrical game.",
  "Benoni Defense": "Black challenges d4 with c5 and seeks queenside counterplay against White's space.",
  "Catalan Opening": "White combines d4 and c4 with a bishop on g2 that presses the long diagonal.",
  "Bird Opening": "White claims e5 with the f-pawn, at some cost to king safety."
};
export const ideaFor = name => IDEAS[name.split(":")[0].split(",")[0]];

const material = (game, color) => game.board().flat().reduce((sum, p) => sum + (p && p.color === color && p.type !== "k" ? VALUE[p.type] : 0), 0);

function describe(before, after, m, earlier) {
  const notes = [];
  const me = m.color, them = other(me), piece = NAMES[m.piece];
  const castle = /[kq]/.test(m.flags);
  const attacksFrom = (game, from, color) => SQUARES.filter(s => game.attackers(s, color).includes(from));
  const targets = attacksFrom(after, m.to, me);

  if (castle) notes.push("Castles: the king gets to safety and the rook comes into play.");
  if (m.captured) notes.push(`Captures the ${NAMES[m.captured]} on ${m.flags.includes("e") ? m.to[0] + m.from[1] : m.to}${after.isAttacked(m.to, them) ? ", and can be taken back" : ""}.`);
  if (after.isCheck()) notes.push("Gives check, so the reply is forced to deal with it.");

  if (m.piece === "p") {
    if (CENTRE.includes(m.to) && !m.captured) notes.push("Puts a pawn in the centre.");
    const hits = targets.filter(s => CENTRE.includes(s));
    if (hits.length) notes.push(`Controls ${list(hits)}.`);
    if (["g3", "b3"].includes(m.to) && me === "w" || ["g6", "b6"].includes(m.to) && me === "b") notes.push("Makes room to put a bishop on the long diagonal (a fianchetto).");
    const freed = after.board().flat().filter(p => p && p.color === me && p.type === "b" && HOME[me].b.includes(p.square)
      && attacksFrom(after, p.square, me).length > attacksFrom(before, p.square, me).length);
    if (freed.length) notes.push(`Opens a path for the bishop on ${list(freed.map(p => p.square))}.`);
  } else if (!castle) {
    const developed = HOME[me][m.piece]?.includes(m.from) && !earlier.some(e => e.color === me && e.to === m.from);
    if (developed) notes.push(`Develops the ${piece}.`);
    if ((m.piece === "b") && ["g2", "b2", "g7", "b7"].includes(m.to)) notes.push("The bishop now works along the long diagonal.");
    const hits = targets.filter(s => CENTRE.includes(s));
    if (hits.length) notes.push(`From ${m.to} it watches ${list(hits)}.`);
    if (earlier.some(e => e.color === me && e.to === m.from && e.piece === m.piece) && !m.captured) notes.push(`Moves the ${piece} a second time.`);
    if (m.piece === "q" && earlier.length < 10) notes.push("Brings the queen out early, where it can be chased.");
  }

  // Threats: an enemy piece newly attacked that is worth more, or has no defender
  const threats = targets.filter(s => {
    const p = after.get(s);
    return p && p.color === them && p.type !== "k" && (VALUE[p.type] > VALUE[m.piece] || !after.isAttacked(s, them));
  });
  if (threats.length) notes.push(`Attacks the ${list(threats.map(s => `${NAMES[after.get(s).type]} on ${s}`))}.`);

  const pressed = m.piece === "p" || castle ? [] : targets.filter(s => {
    const p = after.get(s);
    return p && p.color === them && "nbrq".includes(p.type) && !threats.includes(s);
  });
  if (pressed.length) notes.push(`Puts pressure on the ${list(pressed.map(s => `${NAMES[after.get(s).type]} on ${s}`))}.`);

  // Pins: take the piece away and see whether the king or queen is then in the line of fire
  if ("brq".includes(m.piece)) for (const s of targets) {
    const p = after.get(s);
    if (!p || p.color !== them || "pkq".includes(p.type)) continue;
    const probe = new Chess(after.fen(), { skipValidation: true });
    probe.remove(s);
    const behind = SQUARES.find(t => {
      const q = probe.get(t);
      return q && q.color === them && (q.type === "k" || q.type === "q") && !after.attackers(t, me).includes(m.to) && probe.attackers(t, me).includes(m.to);
    });
    if (behind) notes.push(`Pins the ${NAMES[p.type]} on ${s} to the ${NAMES[probe.get(behind).type]}.`);
  }

  const guarded = targets.filter(s => {
    const p = after.get(s);
    return p && p.color === me && p.type !== "k" && before.isAttacked(s, them) && !before.attackers(s, me).includes(m.from);
  });
  if (guarded.length) notes.push(`Defends the ${list(guarded.map(s => `${NAMES[after.get(s).type]} on ${s}`))}.`);

  const attacked = after.attackers(m.to, them).length > 0;
  if (!m.captured && m.piece === "p" && attacked && !after.isAttacked(m.to, me) && material(after, me) <= material(after, them)) notes.push("The pawn is left undefended, so this offers it to the opponent.");

  return notes.length ? notes : ["A quiet move that prepares what comes next."];
}

// One entry per move of the line. names maps a position to [code, name].
export function explainLine(line, names) {
  const game = new Chess();
  const played = [];
  let current;
  return line.split(" ").map((san, i) => {
    const before = new Chess(game.fen());
    const move = game.move(san);
    const found = names.get(game.fen().split(" ").slice(0, 4).join(" "));
    const named = found && found[1] !== current ? found : null;
    if (named) current = named[1];
    const notes = describe(before, game, move, played);
    played.push(move);
    return { move, side: side(move.color), label: `${Math.floor(i / 2) + 1}.${i % 2 ? ".." : ""} ${move.san}`, fen: game.fen(), named, notes };
  });
}
