import { useEffect, useRef } from "react";
import { getPref } from "./prefs";
import { Chess } from "chess.js";

let ctx;
const buffers = {};
function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    for (const name of ["move", "capture", "castle", "check", "enpassant", "checkmate", "premove"]) {
      buffers[name] = fetch(`/sounds/${name}.wav`).then(r => r.arrayBuffer()).then(data => ctx.decodeAudioData(data));
    }
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
// Browsers only allow sound after the player has clicked or tapped the page
for (const event of ["pointerdown", "pointerup", "touchend", "keydown"]) window.addEventListener(event, audio);

const KEY = "1chess-sound";
export const soundOn = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };
export const setSound = on => { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* storage blocked */ } };

async function play(name) {
  if (!soundOn()) return;
  const a = audio(), source = a.createBufferSource();
  source.buffer = await buffers[name];
  const volume = a.createGain();
  volume.gain.value = getPref("volume") / 100;
  source.connect(volume).connect(a.destination);
  source.start();
}

// Plays a sound when one move appears or is taken back (not on new game or loading)
export function useMoveSound(chess) {
  const count = chess.history().length;
  const before = useRef(null);
  useEffect(() => {
    const previous = before.current;
    const last = chess.history({ verbose: true }).at(-1);
    // The position is remembered so its sound can be replayed when stepping back
    before.current = { count, last, fen: chess.fen() };
    if (!previous) return;
    if (count === previous.count + 1) play(soundName(last, chess)).catch(() => {});
    else if (count === previous.count - 1 && previous.last) play(soundName(previous.last, new Chess(previous.fen))).catch(() => {});
  }, [count]);
}

function soundName(move, position, ended) {
  if (ended || position.isCheckmate() || position.isDraw()) return "checkmate";
  const f = move.flags;
  return position.isCheck() ? "check" : f.includes("e") ? "enpassant" : f.includes("c") ? "capture" : /[kq]/.test(f) ? "castle" : "move";
}
export const playMove = (move, position, ended) => play(soundName(move, position, ended)).catch(() => {});
export const premoveSound = () => play("premove").catch(() => {});
export const previewSound = () => play("move").catch(() => {});
export const warnSound = () => play("check").catch(() => {});
