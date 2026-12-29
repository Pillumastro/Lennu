import { useSyncExternalStore } from "react";
import { supabase } from "./supabase";

// Real visitors connected right now. Several tabs in one browser count once.
let count = null;
const listeners = new Set();
let key;
try {
  key = localStorage.getItem("1chess-visitor") || crypto.randomUUID();
  localStorage.setItem("1chess-visitor", key);
} catch { key = crypto.randomUUID(); }

const channel = supabase.channel("online", { config: { presence: { key } } });
const set = n => { count = n; listeners.forEach(f => f()); };
channel
  .on("presence", { event: "sync" }, () => set(Object.keys(channel.presenceState()).length))
  .subscribe(status => {
    if (status === "SUBSCRIBED") channel.track({});
    else set(null);
  });

const subscribe = f => { listeners.add(f); return () => listeners.delete(f); };
export const useOnline = () => useSyncExternalStore(subscribe, () => count);
