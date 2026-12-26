import { useEffect, useRef } from "react";

let ctx;
function audio() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
// Browsers only allow sound after the player has clicked or tapped the page
window.addEventListener("pointerdown", audio);

function tone(freq, start, length, { type = "sine", volume = 0.25, to = freq } = {}) {
  const a = audio(), t = a.currentTime + start;
  const osc = a.createOscillator(), gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + length);
}

const sounds = {
  // Wooden knock
  move: () => { tone(220, 0, 0.09, { type: "triangle", volume: 0.5, to: 110 }); tone(900, 0, 0.025, { volume: 0.15 }); },
  // Two sharp warning notes
  check: () => { tone(660, 0, 0.12, { type: "square", volume: 0.12 }); tone(880, 0.13, 0.18, { type: "square", volume: 0.12 }); },
  // Swoosh, then a knock
  enPassant: () => { tone(1400, 0, 0.22, { type: "sawtooth", volume: 0.1, to: 200 }); tone(200, 0.22, 0.12, { type: "triangle", volume: 0.5, to: 90 }); },
  // Falling notes ending on a low chord
  checkmate: () => {
    [784, 659, 523].forEach((f, i) => tone(f, i * 0.16, 0.2, { type: "triangle" }));
    [262, 330, 392].forEach(f => tone(f, 0.5, 0.9, { type: "triangle", volume: 0.18 }));
  }
};

// Plays a sound each time one new move appears (not on undo, new game or loading)
export function useMoveSound(chess) {
  const count = chess.history().length;
  const before = useRef(null);
  useEffect(() => {
    const previous = before.current;
    before.current = count;
    if (previous === null || count !== previous + 1) return;
    const last = chess.history({ verbose: true }).at(-1);
    const name = chess.isCheckmate() ? "checkmate" : chess.isCheck() ? "check" : last.flags.includes("e") ? "enPassant" : "move";
    sounds[name]();
  }, [count]);
}
