import { supabase } from "./supabase";

export const DAILY_REVIEWS = 3;

// Used for guests, and if the database cannot be reached. Clearing browser data resets it.
function onThisDevice(who, game) {
  const KEY = `1chess-reviews-${who}`, day = new Date().toISOString().slice(0, 10);
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    const games = saved?.day === day ? saved.games : [];
    if (!games.includes(game)) {
      if (games.length >= DAILY_REVIEWS) return { allowed: false, left: 0 };
      games.push(game);
      localStorage.setItem(KEY, JSON.stringify({ day, games }));
    }
    return { allowed: true, left: DAILY_REVIEWS - games.length };
  } catch {
    return { allowed: true, left: null }; // storage blocked
  }
}

// Counts one review of this game. Resolves to { allowed, left }.
export async function claimReview(game) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return onThisDevice("guest", game);
  const { data, error } = await supabase.rpc("use_review", { game_moves: game });
  if (!error) return data;
  console.error("Review limit:", error.message);
  return onThisDevice(session.user.id, game);
}
