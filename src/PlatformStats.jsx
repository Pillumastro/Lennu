import { useOnline } from "./presence";

// Only real values. Add future database statistics to this list.
export default function PlatformStats({ puzzles }) {
  const online = useOnline();
  const stats = [
    [online?.toLocaleString() ?? "—", "Players online now"],
    [puzzles, "Puzzles, with a new one daily"],
    ["100–3200", "Bot strength (ELO)"]
  ];
  return (
    <dl className="hp-stats">
      {stats.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}
