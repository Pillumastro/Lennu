// Opening names from github.com/lichess-org/chess-openings (CC0, public domain)
import { useState, useEffect, useMemo } from "react";
import { Chess } from "chess.js";
import { MiniBoard } from "./Home";

let cache;
const load = () => cache ??= fetch("/openings.json")
  .then(r => { if (!r.ok) throw new Error(); return r.json(); })
  .catch(e => { cache = null; throw e; });

function useOpenings() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { load().then(setData, () => setFailed(true)); }, []);
  return [data, failed];
}

const key = game => game.fen().split(" ").slice(0, 4).join(" ");

// Shows the last named position reached, so move order does not matter
export function OpeningName({ moves }) {
  const [data] = useOpenings();
  const names = useMemo(() => new Map(data?.map(([eco, name, , k]) => [k, [eco, name]])), [data]);
  const game = new Chess();
  let found;
  for (const move of moves) {
    game.move(move);
    found = names.get(key(game)) ?? found;
  }
  if (!found) return null;
  return <p style={{ margin: "10px auto", maxWidth: 320, fontWeight: "bold" }}>
    {found[1]} <span style={{ color: "#888", fontWeight: "normal" }}>{found[0]}</span>
  </p>;
}

const input = { width: "100%", boxSizing: "border-box", padding: 12, fontSize: 16, borderRadius: 8, border: "1px solid #333a3f", background: "#22272b", color: "white" };
const btn = { background: "#343a40", color: "white", border: 0, borderRadius: 6, padding: "8px 12px", cursor: "pointer" };
const numbered = moves => moves.split(" ").map((m, i) => (i % 2 ? "" : i / 2 + 1 + ". ") + m).join(" ");

export default function Openings({ onBack }) {
  const [data, failed] = useOpenings();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(null);
  const [picked, setPicked] = useState(null);

  // "Sicilian Defense: Najdorf Variation" belongs to the "Sicilian Defense" family
  const families = useMemo(() => {
    const groups = new Map();
    const words = search.toLowerCase().split(" ").filter(Boolean);
    data?.forEach(row => {
      const text = `${row[0]} ${row[1]}`.toLowerCase();
      if (!words.every(w => text.includes(w))) return;
      const family = row[1].split(":")[0].split(",")[0];
      if (!groups.has(family)) groups.set(family, []);
      groups.get(family).push(row);
    });
    return [...groups].sort((a, b) => a[0].localeCompare(b[0]));
  }, [data, search]);

  return (
    <div style={{ minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 20, textAlign: "left" }}>
      <div style={{ maxWidth: 640, margin: "auto" }}>
        <style>{".mini { display: grid; grid-template-columns: repeat(8, 1fr); } .mini div { aspect-ratio: 1; display: flex; }"}</style>
        <button style={btn} onClick={onBack}>Back to menu</button>
        <h2 style={{ color: "white" }}>Openings</h2>
        <input style={input} placeholder="Search, e.g. Dutch or Exchange" value={search} onChange={e => setSearch(e.target.value)} />
        {failed && <p>Could not load the openings. Reload the page.</p>}
        {!data && !failed && <p>Loading...</p>}
        {data && !families.length && <p>No opening matches that.</p>}
        {families.map(([family, rows]) => (
          <div key={family} style={{ borderBottom: "1px solid #2f3437" }}>
            <button style={{ ...btn, background: "none", width: "100%", textAlign: "left", fontSize: 17 }}
              onClick={() => { setOpen(open === family ? null : family); setPicked(null); }}>
              {family} <span style={{ color: "#888" }}>({rows.length})</span>
            </button>
            {open === family && rows.map(row => {
              const [eco, name, moves] = row;
              const id = name + moves;
              return (
                <div key={id} style={{ padding: "4px 0 4px 16px" }}>
                  <button style={{ ...btn, width: "100%", textAlign: "left" }} onClick={() => setPicked(picked === id ? null : id)}>
                    {name} <span style={{ color: "#888" }}>{eco}</span>
                  </button>
                  {picked === id && <div style={{ maxWidth: 280 }}>
                    <p style={{ color: "#aaa" }}>{numbered(moves)}</p>
                    <MiniBoard fen={row[3] + " 0 1"} />
                  </div>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
