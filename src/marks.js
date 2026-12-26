// Right-click a square to highlight it, or hold right-click and drag to draw an arrow
const squares = new Set();
const arrows = new Set(); // stored as "e2-e4"
let from = null, over = null, svg = null;

const find = name => document.querySelector(`[data-square="${name}"]`);
const squareAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-square]")?.dataset.square || null;
const centre = r => [r.left + r.width / 2, r.top + r.height / 2];

function add(tag, attributes) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const key in attributes) node.setAttribute(key, attributes[key]);
  svg.appendChild(node);
}

function arrow(a, b) {
  const start = find(a), end = find(b);
  if (!start || !end) return;
  const size = start.getBoundingClientRect().width;
  const [x1, y1] = centre(start.getBoundingClientRect());
  const [x2, y2] = centre(end.getBoundingClientRect());
  const angle = Math.atan2(y2 - y1, x2 - x1);
  // The point at a distance back from the tip and to the side of the line
  const point = (back, side) => `${x2 - back * Math.cos(angle) - side * Math.sin(angle)},${y2 - back * Math.sin(angle) + side * Math.cos(angle)}`;
  const head = size * 0.45, width = size * 0.08, wing = size * 0.25;
  const x0 = x1 + size * 0.3 * Math.cos(angle), y0 = y1 + size * 0.3 * Math.sin(angle);
  const sx = width * Math.sin(angle), sy = width * Math.cos(angle);
  add("polygon", {
    points: `${x0 - sx},${y0 + sy} ${point(head, width)} ${point(head, wing)} ${x2},${y2} ${point(head, -wing)} ${point(head, -width)} ${x0 + sx},${y0 - sy}`,
    fill: "#f2a30fd0"
  });
}

function draw() {
  if (!svg) {
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("style", "position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:30");
    document.body.appendChild(svg);
  }
  svg.replaceChildren();
  for (const name of squares) {
    const r = find(name)?.getBoundingClientRect();
    if (r) add("rect", { x: r.left, y: r.top, width: r.width, height: r.height, fill: "#eb4a3c99" });
  }
  for (const key of arrows) arrow(...key.split("-"));
  if (from && over && over !== from) arrow(from, over);
}

const toggle = (set, key) => (set.has(key) ? set.delete(key) : set.add(key));

export function clearMarks() {
  squares.clear();
  arrows.clear();
  from = over = null;
  if (svg) svg.replaceChildren();
}

document.addEventListener("pointerdown", e => {
  if (!squareAt(e)) return;
  if (e.button === 0) return clearMarks();
  if (e.button !== 2) return;
  e.preventDefault();
  from = over = squareAt(e);
});
document.addEventListener("pointermove", e => {
  if (!from) return;
  over = squareAt(e);
  draw();
});
document.addEventListener("pointerup", e => {
  if (e.button !== 2 || !from) return;
  const to = squareAt(e);
  if (to === from) toggle(squares, from);
  else if (to) toggle(arrows, `${from}-${to}`);
  from = over = null;
  draw();
});
document.addEventListener("contextmenu", e => {
  if (e.target.closest?.("[data-square]")?.dataset.square) e.preventDefault();
});
const redraw = () => { if (squares.size || arrows.size) draw(); };
window.addEventListener("scroll", redraw, true);
window.addEventListener("resize", redraw);
