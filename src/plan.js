import { useEffect, useState } from "react";
import { supabase } from "./supabase";

export const PLAN_NAMES = { free: "Free", plus: "Chess Plus", premium: "Chess Premium" };

// The signed-in player's plan, as the database sees it. null while loading.
export function usePlan() {
  const [plan, setPlan] = useState(null);
  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return "free";
      const { data, error } = await supabase.rpc("my_plan");
      if (error) console.error("Plan:", error.message);
      return PLAN_NAMES[data] ? data : "free";
    }
    load().then(value => { if (active) setPlan(value); });
    return () => { active = false; };
  }, []);
  return plan;
}

// Opens the pricing page from anywhere in the app
export function openPricing() {
  window.history.pushState({ view: "pricing" }, "");
  window.dispatchEvent(new PopStateEvent("popstate"));
}
