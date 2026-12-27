import { useId } from "react";

// Dark tile lit from above with a glowing star: green for Plus, gold for Premium.
// The star shape is from Phosphor Icons (MIT licence).
const BADGES = {
  plus: { name: "Chess Plus", hi: "#eaffc4", mid: "#8fe03a", lo: "#3f7d16", deep: "#12250b" },
  premium: { name: "Chess Premium", hi: "#fff0bd", mid: "#f5b830", lo: "#8a5a0a", deep: "#261b06" }
};
const STAR = "M234.29,114.85l-45,38.83L203,211.75a16.4,16.4,0,0,1-24.5,17.82L128,198.49,77.47,229.57A16.4,16.4,0,0,1,53,211.75l13.76-58.07-45-38.83A16.46,16.46,0,0,1,31.08,86l59-4.76,22.76-55.08a16.36,16.36,0,0,1,30.27,0l22.75,55.08,59,4.76a16.46,16.46,0,0,1,9.37,28.86Z";

const EXTRA = {
  green: BADGES.plus, gold: BADGES.premium,
  blue: { hi: "#d6ecff", mid: "#4aa3ff", lo: "#14508f", deep: "#08192c" },
  purple: { hi: "#eeddff", mid: "#b57bff", lo: "#5a2d96", deep: "#180b2b" },
  red: { hi: "#ffdada", mid: "#ff6464", lo: "#932424", deep: "#2b0909" }
};

export default function PlanBadge({ plan, color, size = 20 }) {
  const id = useId().replace(/:/g, "");
  if (!BADGES[plan]) return null;
  const c = { ...BADGES[plan], ...EXTRA[color], name: BADGES[plan].name };
  const star = { d: STAR, transform: "translate(6.4 6.6) scale(.075)" };
  return (
    <svg className="plan-badge" width={size} height={size} viewBox="0 0 32 32" role="img" aria-label={c.name}
      style={{ flexShrink: 0, verticalAlign: "middle", overflow: "visible", filter: `drop-shadow(0 0 ${Math.max(2, size / 10)}px ${c.mid}88)` }}>
      <title>{c.name}</title>
      <defs>
        <linearGradient id={`r${id}`} x1="0" y1="0" x2=".6" y2="1">
          <stop offset="0" stopColor={c.hi} /><stop offset=".35" stopColor={c.mid} />
          <stop offset=".7" stopColor={c.lo} stopOpacity=".55" /><stop offset="1" stopColor={c.mid} />
        </linearGradient>
        <radialGradient id={`b${id}`} cx=".5" cy=".52" r=".62">
          <stop offset="0" stopColor={c.lo} stopOpacity=".85" /><stop offset=".55" stopColor={c.deep} /><stop offset="1" stopColor="#07090a" />
        </radialGradient>
        <linearGradient id={`s${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="236">
          <stop offset="0" stopColor="#fff" /><stop offset=".45" stopColor={c.hi} /><stop offset="1" stopColor={c.mid} />
        </linearGradient>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".22" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <filter id={`f${id}`} x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="2.4" /></filter>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="8" fill={`url(#b${id})`} />
      <path d="M2 9Q2 2 9 2H23Q30 2 30 9V12Q16 17 2 12Z" fill={`url(#g${id})`} />
      <rect x="1.6" y="1.6" width="28.8" height="28.8" rx="7.4" fill="none" stroke={`url(#r${id})`} strokeWidth="1.6" />
      <path {...star} fill={c.mid} filter={`url(#f${id})`} opacity=".95" />
      <path {...star} fill={`url(#s${id})`} />
    </svg>
  );
}
