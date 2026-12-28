import BotChip, { CHIPS, pieceFor } from "./BotChip";
import EloSlider from "./EloSlider";

// The big icon for the chosen level, the slider, and all five icons underneath
export default function EnginePicker({ elo, onChange }) {
  const current = pieceFor(elo);
  return (
    <div className="ep">
      <div key={current} className="ep-big"><BotChip elo={elo} size={112} /></div>
      <EloSlider value={elo} onChange={onChange} />
      <div className="ep-row">
        {CHIPS.map(([piece, max, pick], i) => {
          const min = i ? CHIPS[i - 1][1] + 100 : 100;
          return (
            <button key={piece} type="button" aria-pressed={piece === current} aria-label={`Engine, ${min} to ${max} ELO`} onClick={() => onChange(pick)}>
              <BotChip elo={max} size={40} />
              <small>{min}+</small>
            </button>
          );
        })}
      </div>
    </div>
  );
}
