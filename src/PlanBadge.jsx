// Plan badges: a green plus for Plus, a gold diamond for Premium.
const BADGES = { plus: { name: "Chess Plus" }, premium: { name: "Chess Premium" } };

export default function PlanBadge({ plan, color, size = 20 }) {
  if (!BADGES[plan]) return null;
  // Plus is a green plus sign. A chosen badge colour shifts its hue
  if (plan === "plus") {
    const turn = { blue: 90, gold: -75, purple: 150, red: -120 }[color] ?? 0;
    return <img className="plan-badge" src="/plus.png" width={size} height={size} alt={BADGES.plus.name}
      title={BADGES.plus.name} style={{ flexShrink: 0, verticalAlign: "middle", filter: `hue-rotate(${turn}deg)` }} />;
  }
  // Premium is a diamond. It is gold, and a chosen badge colour shifts its hue
  if (plan === "premium") {
    const turn = { green: 75, blue: 170, purple: 225, red: -42 }[color] ?? 0;
    return <img className="plan-badge" src="/premium.png" width={size} height={size} alt={BADGES.premium.name}
      title={BADGES.premium.name} style={{ flexShrink: 0, verticalAlign: "middle", filter: `hue-rotate(${turn}deg)` }} />;
  }
}
