import { useEffect, useState } from "react";
import { supabase } from "./supabase";

export const BADGE_COLOURS = { green: "#8fe03a", blue: "#4aa3ff", purple: "#b57bff", gold: "#f5b830", red: "#ff6464" };
export const PREMIUM_BADGES = ["gold", "red"];
export const THEMES = { forest: "#1f5c3e", ocean: "#1b4f7a", violet: "#4b2f7a", ember: "#7a3320" };
export const EMOJIS = ["🔥", "⚡", "🎯", "🧠", "🚀", "🌟", "🐉", "🦊", "🐺", "🎩", "🍀", "😎"];
export const gifUrl = path => supabase.storage.from("avatar-gifs").getPublicUrl(path).data.publicUrl;

// What each player's plan lets others see. Lookups made at the same moment share one request.
const cache = new Map(), listeners = new Set();
let queue = new Set(), timer = null;

async function flush() {
  const ids = [...queue];
  queue = new Set();
  timer = null;
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    const { data, error } = await supabase.rpc("public_perks", { ids: part });
    if (error) console.error("Perks:", error.message);
    part.forEach(id => cache.set(id, { at: Date.now(), value: (Array.isArray(data) && data.find(row => row.user_id === id)) || null }));
  }
  listeners.forEach(update => update());
}

function request(id) {
  queue.add(id);
  timer ??= setTimeout(flush, 30);
}

export function refreshPerks(id) {
  request(id);
}

export function usePerks(id) {
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!id) return;
    const update = () => redraw(n => n + 1);
    listeners.add(update);
    const hit = cache.get(id);
    if (!hit || Date.now() - hit.at > 60000) request(id);
    return () => { listeners.delete(update); };
  }, [id]);
  return cache.get(id)?.value ?? null;
}

// Class and colour for a themed or moving profile card (the chessboard skin in perks.css)
export function cardLook(perks) {
  if (!perks?.theme && !perks?.background) return {};
  return {
    className: perks.background ? "skin skin-moving" : "skin",
    style: { "--skin": THEMES[perks.theme] ?? "#6b4a12" }
  };
}
