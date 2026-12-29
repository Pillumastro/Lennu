import { useEffect, useState } from "react";

// How many characters to show: the whole text is typed in 1.5 seconds
export function useTyped(text) {
  const [state, setState] = useState({ text: "", n: 0 });
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / 1500);
      setState({ text, n: Math.round(p * text.length) });
      if (p === 1) clearInterval(timer);
    }, 30);
    return () => clearInterval(timer);
  }, [text]);
  return state.text === text ? state.n : 0;
}

// The part not typed yet stays invisible, so the box does not jump while typing
export const Part = ({ text, n }) => <>{text.slice(0, Math.max(0, n))}<span style={{ visibility: "hidden" }}>{text.slice(Math.max(0, n))}</span></>;
