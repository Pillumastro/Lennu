const COLORS = { great: "#5b8bb0", brilliant: "#1baca6" };

const CSS = `
.mfx{position:absolute;width:12.5%;height:12.5%;pointer-events:none;z-index:20}
.mfx>*{position:absolute;box-sizing:border-box}
.mfx-fill{inset:0;background:var(--c);opacity:.5;animation:mfx-pop .35s cubic-bezier(.2,1.6,.4,1) both}
.mfx-ring{inset:0;border:4px solid #fff;border-radius:50%;opacity:0;animation:mfx-ring .5s ease-out}
.mfx-spark{left:50%;top:50%;width:9%;height:9%;margin:-4.5%;background:#fff;opacity:0;animation:mfx-spark .5s ease-out}
.mfx-badge{right:-16%;top:-16%;width:38%;height:38%;border-radius:50%;background:var(--c);border:2px solid #fff;color:#fff;display:flex;align-items:center;justify-content:center;font:700 clamp(10px,2vw,18px)/1 sans-serif;animation:mfx-badge .45s .12s both}
@keyframes mfx-pop{from{transform:scale(0)}to{transform:scale(1)}}
@keyframes mfx-ring{from{transform:scale(.4);opacity:1}to{transform:scale(2.4);opacity:0}}
@keyframes mfx-spark{from{transform:rotate(var(--a)) translateY(0) rotate(45deg);opacity:1}to{transform:rotate(var(--a)) translateY(-700%) rotate(45deg) scale(.3);opacity:0}}
@keyframes mfx-badge{0%{transform:scale(0)}55%{transform:scale(1.35) rotate(14deg)}75%{transform:scale(.9) rotate(-8deg)}100%{transform:none}}
@media (prefers-reduced-motion:reduce){.mfx *{animation:none!important}}
`;

// square: "d2"; type: "great" | "brilliant"; flipped: true when Black is at the bottom
export default function MoveEffect({ square, type, flipped = false }) {
  if (!square || !COLORS[type]) return null;
  let col = square.charCodeAt(0) - 97;
  let row = 8 - Number(square[1]);
  if (flipped) { col = 7 - col; row = 7 - row; }
  return (
    <div
      key={square + type}
      className="mfx"
      style={{ left: `${col * 12.5}%`, top: `${row * 12.5}%`, "--c": COLORS[type] }}
    >
      <style>{CSS}</style>
      <span className="mfx-fill" />
      <span className="mfx-ring" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <span key={a} className="mfx-spark" style={{ "--a": `${a}deg` }} />
      ))}
      <span className="mfx-badge">{type === "brilliant" ? "!!" : "!"}</span>
    </div>
  );
}
