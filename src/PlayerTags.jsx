import PlanBadge from "./PlanBadge";
import { usePerks } from "./perks";
import { getPref } from "./prefs";

// Plan badge and chosen emoji, shown next to a player's name
export default function PlayerTags({ id, size = 15 }) {
  const perks = usePerks(id);
  if (!perks) return null;
  return <> {getPref("badges") && <PlanBadge plan={perks.plan} color={perks.badge_color} size={size} />}{perks.emoji && <span style={{ marginLeft: 5 }}>{perks.emoji}</span>}</>;
}
