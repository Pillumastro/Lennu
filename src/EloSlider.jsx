import { LEVELS } from "./engine";

// The numbered ticks. They are spaced evenly so the numbers never crowd each other.
const MARKS = [100, 250, 500, 1000, 1500, 2000, 2500, 3200];
const STOPS = MARKS;

// Where an ELO sits on the track, from 0 to 1
function place(elo) {
  const i = Math.max(1, STOPS.findIndex(stop => stop >= elo));
  return (i - 1 + (elo - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1])) / (MARKS.length - 1);
}
// Keeps ticks and numbers lined up with the centre of the 26px knob
const at = elo => `calc(13px + (100% - 26px) * ${place(elo)})`;

const css = `
.elo { -webkit-appearance: none; appearance: none; position: relative; width: 100%; height: 28px; margin: 0; background: none; cursor: pointer; }
.elo::-webkit-slider-runnable-track { height: 2px; background: linear-gradient(90deg, #81b64c var(--p), #999 var(--p)); }
.elo::-moz-range-track { height: 2px; background: #999; }
.elo::-moz-range-progress { height: 2px; background: #81b64c; }
.elo::-webkit-slider-thumb { -webkit-appearance: none; width: 26px; height: 26px; margin-top: -12px; border: 0; border-radius: 50%; background: #fff; }
.elo::-moz-range-thumb { width: 26px; height: 26px; border: 0; border-radius: 50%; background: #fff; }
`;

export default function EloSlider({ value, onChange }) {
  // Arrow keys move one level at a time
  function onKey(e) {
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -LEVELS.length, End: LEVELS.length }[e.key];
    if (!step) return;
    e.preventDefault();
    onChange(LEVELS[Math.max(0, Math.min(LEVELS.length - 1, LEVELS.indexOf(value) + step))]);
  }
  // Dragging picks the level closest to the knob
  const nearest = spot => LEVELS.reduce((best, elo) => Math.abs(place(elo) - spot) < Math.abs(place(best) - spot) ? elo : best);
  return (
    <div style={{ background: "#32302d", borderRadius: 8, padding: "14px 10px", margin: "8px 0", color: "#fff", textAlign: "left" }}>
      <style>{css}</style>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><b style={{ fontSize: 18 }}>Engine</b><span style={{ color: "#ccc" }}>{value} ELO</span></div>
      <div style={{ position: "relative" }}>
        {MARKS.map(elo => <i key={elo} style={{ position: "absolute", left: at(elo), top: 8, width: 1, height: 12, background: elo <= value ? "#81b64c" : "#999" }} />)}
        <input className="elo" type="range" min="0" max="1000" step="1" value={Math.round(place(value) * 1000)} aria-label="Stockfish ELO" aria-valuetext={`${value} ELO`}
          onChange={e => onChange(nearest(e.target.value / 1000))} onKeyDown={onKey} style={{ "--p": `${place(value) * 100}%` }} />
      </div>
      <div style={{ position: "relative", height: 18, marginTop: 6, fontSize: 11, color: "#aaa" }}>
        {MARKS.map(elo => <span key={elo} style={{ position: "absolute", left: at(elo), transform: "translateX(-50%)" }}>{elo}</span>)}
      </div>
    </div>
  );
}
