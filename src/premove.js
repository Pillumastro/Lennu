// Every square a piece could reach on an empty board. Pieces in the way are ignored,
// because they may have moved by the time the premove is played.
export function premoveTargets(chess, from) {
  const piece = from && chess.get(from);
  if (!piece) return [];
  const up = piece.color === "w" ? 1 : -1;
  const home = piece.color === "w" ? "1" : "8";
  const out = [];
  for (const file of "abcdefgh") {
    for (let rank = 1; rank <= 8; rank++) {
      const x = file.charCodeAt(0) - from.charCodeAt(0), y = rank - Number(from[1]);
      const ax = Math.abs(x), ay = Math.abs(y);
      if (!ax && !ay) continue;
      const straight = !ax || !ay, diagonal = ax === ay;
      const castle = from === "e" + home && rank === Number(home) && "acgh".includes(file);
      const ok = {
        n: ax * ay === 2,
        b: diagonal,
        r: straight,
        q: straight || diagonal,
        k: (ax <= 1 && ay <= 1) || castle,
        p: (y === up && ax <= 1) || (!x && y === 2 * up && from[1] === (piece.color === "w" ? "2" : "7"))
      }[piece.type];
      if (ok) out.push(file + rank);
    }
  }
  return out;
}

// The board as it would look after every queued premove, one on top of the other
export function premoved(chess, queue) {
  if (!queue.length) return chess;
  const pieces = new Map(chess.board().flat().filter(Boolean).map(p => [p.square, p]));
  const shift = (from, to) => {
    const piece = pieces.get(from);
    if (!piece) return;
    pieces.delete(from);
    pieces.set(to, piece.type === "p" && (to[1] === "1" || to[1] === "8") ? { ...piece, type: "q" } : piece);
  };
  for (const { from, to } of queue) {
    const piece = pieces.get(from), other = pieces.get(to);
    const rank = from[1];
    // Castling, whether dropped on the rook or two squares over, moves the rook too
    const onRook = piece?.type === "k" && other?.type === "r" && other.color === piece.color;
    if (piece?.type === "k" && from[0] === "e" && to[1] === rank && (onRook || to[0] === "g" || to[0] === "c")) {
      const short = to[0] > "e";
      shift(from, (short ? "g" : "c") + rank);
      shift((short ? "h" : "a") + rank, (short ? "f" : "d") + rank);
    } else shift(from, to);
  }
  return { get: square => pieces.get(square) };
}
