// The page behind the book button: one for every line in openings.json
import { useEffect, useState } from "react";
import { Chess } from "chess.js";
import Square, { wood } from "./Square";
import { ideaFor } from "./explain";

export default function OpeningPage({ line }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const sans = data?.find(row => row[2] === line)?.[2].split(" ") ?? [];
  const [ply, setPly] = useState(null);

  useEffect(() => {
    fetch("/openings.json").then(r => r.json()).then(setData).catch(() => setFailed(true));
  }, []);

  const page = { minHeight: "100vh", boxSizing: "border-box", padding: 16, background: "#161819", color: "#e9ecef", font: "15px/1.7 system-ui, sans-serif", textAlign: "left" };
  if (!sans.length) return <div style={page}>{failed ? "Could not load the opening. Reload the page." : data ? "This opening was not found." : "Loading..."}</div>;

  const [eco, name] = data.find(row => row[2] === line);
  const at = ply ?? sans.length;
  const game = new Chess();
  let last;
  for (const san of sans.slice(0, at)) last = game.move(san);
  const numbered = sans.map((san, i) => (i % 2 ? san : `${i / 2 + 1}.${san}`)).join(" ");
  const family = name.split(":")[0].split(",")[0];
  const variations = data.filter(row => row[1].split(":")[0].split(",")[0] === family).length;
  const first = `${sans[0]}${sans[1] ? ` ${sans[1]}` : ""}`;
  const idea = ideaFor(name) ?? `The ${family} is a named line in opening theory. This one begins 1.${first}.`;
  const button = { background: "#343a40", color: "#fff", border: 0, borderRadius: 6, padding: 10, cursor: "pointer" };

  return (
    <div style={page}>
      <title>{name}</title>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 20 }}>
        <div style={{ width: "min(100%, 480px)" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(8, minmax(0, 1fr))", borderRadius: 6, overflow: "hidden" }}>
            {game.board().flatMap((row, r) => row.map((piece, c) => {
              const square = "abcdefgh"[c] + (8 - r), light = (r + c) % 2 === 0;
              return (
                <div key={square} className="cg-wrap" style={{ aspectRatio: 1, display: "flex", position: "relative", background: wood(light, last && (last.from === square || last.to === square)) }}>
                  <Square piece={piece} square={square} index={r * 8 + c} light={light} />
                </div>
              );
            }))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginTop: 8 }}>
            {[["⏮", "Start", 0], ["◀", "Previous move", at - 1], ["▶", "Next move", at + 1], ["⏭", "End", sans.length]].map(([icon, label, to]) => {
              const off = to < 0 || to > sans.length || to === at;
              return <button key={label} aria-label={label} disabled={off} style={{ ...button, opacity: off ? 0.4 : 1 }} onClick={() => setPly(to)}>{icon}</button>;
            })}
          </div>
        </div>
        <div style={{ flex: "1 1 280px", maxWidth: 420, background: "#262522", borderRadius: 8, padding: 20 }}>
          <h1 style={{ margin: 0, color: "#fff", fontSize: 28, lineHeight: 1.25 }}>{name}</h1>
          <p style={{ fontSize: 18, fontWeight: 700 }}>{numbered}</p>
          <p>{idea}</p>
          <p style={{ color: "#999" }}>ECO code {eco}. The book has {variations} {variations === 1 ? "line" : "lines"} in the {family} family.</p>
        </div>
      </div>
    </div>
  );
}
