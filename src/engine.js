import { Chess } from "chess.js";

// Below 1320 Stockfish has no Elo limiter, so those levels search shallowly and
// choose weaker moves on purpose. random = chance of playing any legal move;
// spread = how readily a worse move is picked (in centipawns). Elo is approximate.
const WEAK = {
  100: { depth: 1, random: 0.5, spread: 600 },
  250: { depth: 1, random: 0.35, spread: 400 },
  400: { depth: 2, random: 0.22, spread: 250 },
  700: { depth: 3, random: 0.1, spread: 150 },
  900: { depth: 4, random: 0.06, spread: 100 },
  1000: { depth: 5, random: 0.04, spread: 70 }
};

export const LEVELS = [100, 250, 400, 700, 900, 1000, 1300, 1700, 2000, 2250, 2500, 2800, 3200];

function pick(moves, spread) {
  const best = Math.max(...moves.map(m => m.score));
  const weights = moves.map(m => Math.exp((m.score - best) / spread));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  return (moves.find((_, i) => (r -= weights[i]) <= 0) ?? moves[0]).move;
}

// Runs Stockfish in a Web Worker so the page stays responsive.
// Returns a function that cancels the search.
export function think(history, elo, onMove, onError) {
  const weak = WEAK[elo];
  const found = [];
  const worker = new Worker("/stockfish/stockfish-19-lite-single.js");
  const send = text => worker.postMessage(text);
  const timer = setTimeout(fail, 45000);

  function stop() {
    clearTimeout(timer);
    worker.terminate();
  }
  function fail() {
    stop();
    onError();
  }

  worker.onerror = fail;
  worker.onmessage = ({ data }) => {
    const line = String(data);
    if (line === "uciok") {
      if (weak) send("setoption name MultiPV value 64");
      else if (elo < 3200) {
        send("setoption name UCI_LimitStrength value true");
        send(`setoption name UCI_Elo value ${Math.max(elo, 1320)}`);
      }
      send("isready");
    } else if (line === "readyok") {
      send(`position startpos${history.length ? " moves " + history.join(" ") : ""}`);
      send(weak ? `go depth ${weak.depth}` : `go movetime ${elo === 3200 ? 2000 : 1000}`);
    } else if (weak && line.startsWith("info")) {
      const m = line.match(/ multipv (\d+) .*?score (cp|mate) (-?\d+).* pv (\S+)/);
      if (!m) return;
      // Capped so weak levels can overlook mates and other huge swings
      const score = m[2] === "mate" ? Math.sign(m[3]) * 1500 : Math.max(-1500, Math.min(1500, Number(m[3])));
      found[m[1] - 1] = { move: m[4], score };
    } else if (line.startsWith("bestmove")) {
      stop();
      let move = line.split(" ")[1];
      if (weak && Math.random() < weak.random) {
        const game = new Chess();
        history.forEach(h => game.move(toMove(h)));
        const legal = game.moves({ verbose: true });
        move = legal[Math.floor(Math.random() * legal.length)].lan;
      } else if (weak && found.length) {
        move = pick(found.filter(Boolean), weak.spread);
      }
      onMove(move);
    }
  };
  send("uci");
  return stop;
}

export const toMove = uci => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
