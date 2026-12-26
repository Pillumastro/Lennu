import { useEffect, useRef } from "react";

let ctx;
const buffers = {};
function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    for (const name of ["move", "capture", "castle", "check", "enpassant", "checkmate"]) {
      buffers[name] = fetch(`/sounds/${name}.wav`).then(r => r.arrayBuffer()).then(data => ctx.decodeAudioData(data));
    }
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
// Browsers only allow sound after the player has clicked or tapped the page
window.addEventListener("pointerdown", audio);

async function play(name) {
  const a = audio(), source = a.createBufferSource();
  source.buffer = await buffers[name];
  source.connect(a.destination);
  source.start();
}

// Plays a sound each time one new move appears (not on undo, new game or loading)
export function useMoveSound(chess) {
  const count = chess.history().length;
  const before = useRef(null);
  useEffect(() => {
    const previous = before.current;
    before.current = count;
    if (previous === null || count !== previous + 1) return;
    const last = chess.history({ verbose: true }).at(-1);
    const name = chess.isCheckmate() ? "checkmate" : chess.isCheck() ? "check" : last.flags.includes("e") ? "enpassant"
      : last.flags.includes("c") ? "capture" : /[kq]/.test(last.flags) ? "castle" : "move";
    play(name).catch(() => {});
  }, [count]);
}
