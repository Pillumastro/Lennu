// Plan badges: a blue plus for Plus, a diamond for Premium.
const BADGES = { plus: { name: "Chess Plus" }, premium: { name: "Chess Premium" } };

export default function PlanBadge({ plan, color, size = 20 }) {
  if (!BADGES[plan]) return null;
  // Plus is a blue plus sign. A chosen badge colour shifts its hue
  if (plan === "plus") {
    const turn = { green: -90, gold: -170, purple: 55, red: 145 }[color] ?? 0;
    return <img className="plan-badge" src="/plus.svg" width={size} height={size} alt={BADGES.plus.name}
      title={BADGES.plus.name} style={{ flexShrink: 0, verticalAlign: "middle", filter: `hue-rotate(${turn}deg)` }} />;
  }
  // Premium is a diamond. It is green, and a chosen badge colour shifts its hue
  if (plan === "premium") {
    const turn = { gold: -98, blue: 72, purple: 125, red: -140 }[color] ?? 0;
    return <img className="plan-badge" src="/premium.png" width={size} height={size} alt={BADGES.premium.name}
      title={BADGES.premium.name} style={{ flexShrink: 0, verticalAlign: "middle", filter: `hue-rotate(${turn}deg)` }} />;
  }
}
