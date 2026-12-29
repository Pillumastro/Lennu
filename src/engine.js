import { Chess } from "chess.js";

// Below 1320 Stockfish has no Elo limiter, so those levels search shallowly and
// choose weaker moves on purpose. random = chance of playing any legal move;
// spread = how readily a worse move is picked (in centipawns). Elo is approximate.
// Each row is [elo, depth, random, spread]. Levels in between are blended.
const WEAK = [
  [100, 1, 0.5, 600],
  [250, 1, 0.35, 400],
  [400, 2, 0.22, 250],
  [700, 3, 0.1, 150],
  [900, 4, 0.06, 100],
  [1000, 5, 0.04, 70],
  [1300, 7, 0, 40]
];

function weakLevel(elo) {
  if (elo >= 1300) return null;
  const i = Math.max(1, WEAK.findIndex(row => row[0] >= elo));
  const low = WEAK[i - 1], high = WEAK[i];
  const t = Math.max(0, (elo - low[0]) / (high[0] - low[0]));
  const mix = n => low[n] + (high[n] - low[n]) * t;
  return { depth: Math.round(mix(1)), random: mix(2), spread: mix(3) };
}

// Every 100 from 100 to 3200, plus 250
export const LEVELS = [...Array.from({ length: 32 }, (_, i) => (i + 1) * 100), 250].sort((a, b) => a - b);

function pick(moves, spread) {
  const best = Math.max(...moves.map(m => m.score));
  const weights = moves.map(m => Math.exp((m.score - best) / spread));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  return (moves.find((_, i) => (r -= weights[i]) <= 0) ?? moves[0]).move;
}

// Runs Stockfish in a Web Worker so the page stays responsive.
// Returns a function that cancels the search.
export function think(history, elo, onMove, onError, time) {
  const weak = weakLevel(elo);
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
      send(weak ? `go depth ${weak.depth}` : `go movetime ${time ?? (elo === 3200 ? 2000 : 1000)}`);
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

// The hint engine. It is loaded once and kept running, because starting Stockfish is the slow part.
let scoutWorker, ready = false, waiting = null, running = null;

function next() {
  if (!ready || running || !waiting) return;
  [running, waiting] = [waiting, null];
  const { history } = running;
  scoutWorker.postMessage(`position startpos${history.length ? " moves " + history.join(" ") : ""}`);
  scoutWorker.postMessage("go movetime 400");
}

export function warmScout() {
  if (scoutWorker) return;
  scoutWorker = new Worker("/stockfish/stockfish-19-lite-single.js");
  scoutWorker.onerror = () => {
    const jobs = [running, waiting];
    scoutWorker.terminate();
    scoutWorker = running = waiting = null;
    ready = false;
    jobs.forEach(job => job && !job.cancelled && job.onError());
  };
  scoutWorker.onmessage = ({ data }) => {
    const line = String(data);
    if (line === "uciok") scoutWorker.postMessage("isready");
    else if (line === "readyok") { ready = true; next(); }
    else if (line.startsWith("bestmove") && running) {
      const job = running;
      running = null;
      if (!job.cancelled) job.onMove(line.split(" ")[1]);
      next();
    }
  };
  scoutWorker.postMessage("uci");
}

// Finds the best move at full strength. Returns a function that cancels the search.
export function scout(history, onMove, onError) {
  const job = { history, onMove, onError };
  warmScout();
  waiting = job;
  next();
  return () => {
    job.cancelled = true;
    if (waiting === job) waiting = null;
    if (running === job) scoutWorker.postMessage("stop");
  };
}
