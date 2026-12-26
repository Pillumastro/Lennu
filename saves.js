// Keeps unfinished games on this device
import { Chess } from "chess.js";
import { toMove } from "./engine";

const PRACTICE = "1chess-practice";
const BOT = "1chess-bot";

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

export function loadPractice() {
  const game = new Chess();
  try {
    game.loadPgn(localStorage.getItem(PRACTICE) ?? "");
    return game;
  } catch {
    return new Chess();
  }
}
export const savePractice = game => write(PRACTICE, game.pgn());

export function loadBot() {
  try {
    const saved = JSON.parse(localStorage.getItem(BOT));
    if (!saved) return null;
    const game = new Chess();
    saved.history.forEach(h => game.move(toMove(h))); // throws if the save is broken
    return { ...saved, over: saved.resigned || game.isGameOver() };
  } catch {
    return null;
  }
}
export const saveBot = bot => write(BOT, JSON.stringify(bot));

export function clearSaves() {
  try {
    localStorage.removeItem(PRACTICE);
    localStorage.removeItem(BOT);
  } catch {}
}
