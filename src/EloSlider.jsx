import { LEVELS } from "./engine";

const MARKS = [1, 5, 8, 10, 12]; // 250, 1000, 2000, 2500, 3200: far enough apart not to overlap
const last = LEVELS.length - 1;
// Keeps ticks and numbers lined up with the centre of the 26px knob
const at = i => `calc(13px + (100% - 26px) * ${i / last})`;

const css = `
.elo { -webkit-appearance: none; appearance: none; position: relative; width: 100%; height: 28px; margin: 0; background: none; cursor: pointer; }
.elo::-webkit-slider-runnable-track { height: 2px; background: linear-gradient(90deg, #81b64c var(--p), #999 var(--p)); }
.elo::-moz-range-track { height: 2px; background: #999; }
.elo::-moz-range-progress { height: 2px; background: #81b64c; }
.elo::-webkit-slider-thumb { -webkit-appearance: none; width: 26px; height: 26px; margin-top: -12px; border: 0; border-radius: 50%; background: #fff; }
.elo::-moz-range-thumb { width: 26px; height: 26px; border: 0; border-radius: 50%; background: #fff; }
`;

export default function EloSlider({ value, onChange }) {
  const index = LEVELS.indexOf(value);
  return (
    <div style={{ background: "#32302d", borderRadius: 8, padding: "14px 16px", margin: "8px 0", color: "#fff", textAlign: "left" }}>
      <style>{css}</style>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><b style={{ fontSize: 18 }}>Engine</b><span style={{ color: "#ccc" }}>{value} ELO</span></div>
      <div style={{ position: "relative" }}>
        {MARKS.map(i => <i key={i} style={{ position: "absolute", left: at(i), top: 8, width: 1, height: 12, background: i <= index ? "#81b64c" : "#999" }} />)}
        <input className="elo" type="range" min="0" max={last} step="1" value={index} aria-label="Stockfish ELO" aria-valuetext={`${value} ELO`}
          onChange={e => onChange(LEVELS[e.target.value])} style={{ "--p": `${index / last * 100}%` }} />
      </div>
      <div style={{ position: "relative", height: 18, marginTop: 6, fontSize: 12, color: "#aaa" }}>
        {MARKS.map(i => <span key={i} style={{ position: "absolute", left: at(i), transform: `translateX(${i === last ? "-75%" : "-50%"})` }}>{LEVELS[i]}</span>)}
      </div>
    </div>
  );
}
