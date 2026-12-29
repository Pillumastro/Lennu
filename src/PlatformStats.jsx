import { useOnline } from "./presence";

// Only real values. Add future database statistics to this list.
export default function PlatformStats({ puzzles }) {
  const online = useOnline();
  const stats = [
    [online?.toLocaleString() ?? "—", "Players online now"],
    [puzzles, "Puzzles, with a new one daily"],
    ["33", "Stockfish levels, 100 to 3200"]
  ];
  return (
    <dl className="hp-stats">
      {stats.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}
