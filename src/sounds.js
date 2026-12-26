import { useEffect, useRef } from "react";

let ctx;
function audio() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
// Browsers only allow sound after the player has clicked or tapped the page
window.addEventListener("pointerdown", audio);

// A burst of filtered noise sounds like wood hitting wood
function hit(start, freq, volume, length = 0.07, sharpness = 1.2) {
  const a = audio(), t = a.currentTime + start;
  const buffer = a.createBuffer(1, Math.ceil(a.sampleRate * length), a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / data.length);
  const source = a.createBufferSource(), filter = a.createBiquadFilter(), gain = a.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = sharpness;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(a.destination);
  source.start(t);
}
// A knock is the click of contact plus the deeper body of the board
function knock(start, strength = 1) {
  hit(start, 1500, 0.9 * strength, 0.04);
  hit(start, 320, 1.8 * strength, 0.1, 2);
}

const sounds = {
  move: () => knock(0),
  // Louder double clack of one piece striking another
  capture: () => { hit(0, 2600, 1.4, 0.05); knock(0.035, 1.5); },
  castle: () => { knock(0); knock(0.14, 0.9); },
  check: () => { knock(0, 1.2); hit(0.09, 3200, 1.3, 0.06, 4); },
  // A short slide, then the capture
  enPassant: () => { hit(0, 900, 0.7, 0.22, 0.7); hit(0.2, 2600, 1.4, 0.05); knock(0.23, 1.5); },
  checkmate: () => { knock(0, 1.6); knock(0.25, 1.1); knock(0.5, 2); }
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
    const name = chess.isCheckmate() ? "checkmate" : chess.isCheck() ? "check" : last.flags.includes("e") ? "enPassant"
      : last.flags.includes("c") ? "capture" : /[kq]/.test(last.flags) ? "castle" : "move";
    sounds[name]();
  }, [count]);
}
