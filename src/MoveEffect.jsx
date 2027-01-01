import { useLayoutEffect, useRef } from "react";
import "./move-effect.css";

// Sits inside the landing square: the piece leaps in, then the square pops
export default function MoveEffect({ from, color, duration }) {
  const box = useRef(null);
  useLayoutEffect(() => {
    const cell = box.current.parentElement, piece = cell.querySelector("piece");
    const start = cell.parentElement.querySelector(`[data-at="${from}"]`);
    if (!duration || !piece || !start) return;
    const a = start.getBoundingClientRect(), b = cell.getBoundingClientRect();
    const x = a.left - b.left, y = a.top - b.top, up = b.height * 0.6;
    const leap = piece.animate([
      { transform: `translate(${x}px, ${y}px)`, zIndex: 30 },
      { transform: `translate(${x}px, ${y - up}px) scale(1.25)`, zIndex: 30, offset: 0.35 },
      { transform: `translate(0px, ${-up}px) scale(1.25)`, zIndex: 30, offset: 0.75 },
      { transform: "none", zIndex: 30 },
    ], { duration, easing: "ease-in-out" });
    return () => leap.cancel();
  }, []);
  return (
    <span ref={box} className={`mfx${duration ? "" : " still"}`} style={{ "--c": color, "--land": `${duration}ms` }}>
      <i className="fill" />
      <i className="ring" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map(a => <i key={a} className="spark" style={{ "--a": `${a}deg` }} />)}
    </span>
  );
}
