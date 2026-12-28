import { useId } from "react";
import "./perks.css";

// Plan badges: a chunky plus for Plus, a cut gem for Premium, both drawn here
const BADGES = { plus: { name: "Chess Plus" }, premium: { name: "Chess Premium" } };
// Light, main and edge shade of each badge colour
const SHADES = {
  green: ["#d4ff8a", "#6fce27", "#2f6b12"], blue: ["#a8e4ff", "#2f8cff", "#12418f"], purple: ["#e6c8ff", "#9d55f5", "#4b1d91"],
  gold: ["#fff0a3", "#f5ad1f", "#8a5200"], red: ["#ffc0b5", "#f24b55", "#8c1224"]
};
const SHAPES = {
  plus: "M9 3q0-1.500 1.500-1.500h5q1.500 0 1.500 1.500v6h6q1.500 0 1.500 1.500v5q0 1.500-1.500 1.500h-6v6q0 1.500-1.500 1.500h-5Q9 24.500 9 23v-6H3q-1.500 0-1.500-1.500v-5Q1.500 9 3 9h6z",
  premium: "M7 3h12l5.500 7.500L13 24 1.500 10.500z"
};

export default function PlanBadge({ plan, color, size = 16 }) {
  const id = useId();
  if (!BADGES[plan]) return null;
  const [light, main, edge] = SHADES[color] ?? SHADES[plan === "plus" ? "green" : "gold"];
  return (
    <svg className="plan-badge" width={size} height={size} viewBox="0 0 26 26" role="img" aria-label={BADGES[plan].name}>
      <title>{BADGES[plan].name}</title>
      <defs>
        <linearGradient id={id + "fill"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={light} /><stop offset=".65" stopColor={main} /></linearGradient>
        <clipPath id={id + "clip"}><path d={SHAPES[plan]} /></clipPath>
      </defs>
      <path d={SHAPES[plan]} fill={`url(#${id}fill)`} stroke={edge} strokeWidth="2" strokeLinejoin="round" />
      <g clipPath={`url(#${id}clip)`}>
        {plan === "premium"
          ? <path d="M1.500 10.500h23M7 3l2 7.500L13 24l4-13.500L19 3M9 10.500L13 3l4 7.500" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1" />
          : <path d="M11 4h3M4 11h4" stroke="#fff" strokeOpacity=".85" strokeWidth="2" strokeLinecap="round" />}
        <rect className="glint" x="0" y="-2" width="6" height="30" fill="#fff" fillOpacity=".65" />
      </g>
      <path className="spark" d="M21 0q.8 3.200 4 4-3.200.8-4 4-.8-3.200-4-4 3.200-.8 4-4z" fill="#fff" stroke={edge} strokeWidth=".6" />
    </svg>
  );
}
