// Right-click a square to highlight it, or hold right-click and drag to draw an arrow
const squares = new Set();
const arrows = new Set(); // stored as "e2-e4"
let from = null, over = null, svg = null;

const find = name => document.querySelector(`[data-square="${name}"]`);
const squareAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-square]")?.dataset.square || null;
const centre = r => [r.left + r.width / 2, r.top + r.height / 2];

function add(tag, attributes, parent = svg) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const key in attributes) node.setAttribute(key, attributes[key]);
  parent.appendChild(node);
  return node;
}

function arrow(a, b) {
  const start = find(a), end = find(b);
  if (!start || !end) return;
  const size = start.getBoundingClientRect().width;
  const [x1, y1] = centre(start.getBoundingClientRect());
  const [x2, y2] = centre(end.getBoundingClientRect());
  // A knight's arrow bends: two squares first, then one to the side
  const files = Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), ranks = Math.abs(a[1] - b[1]);
  const knight = files * ranks === 2;
  const sideways = Math.abs(x2 - x1) > Math.abs(y2 - y1);
  const [cx, cy] = knight ? (sideways ? [x2, y1] : [x1, y2]) : [x1, y1];
  const first = knight ? Math.atan2(cy - y1, cx - x1) : Math.atan2(y2 - y1, x2 - x1);
  const last = Math.atan2(y2 - cy, x2 - cx);
  const head = size * 0.45, wing = size * 0.25;
  const x0 = x1 + size * 0.3 * Math.cos(first), y0 = y1 + size * 0.3 * Math.sin(first);
  const bx = x2 - head * Math.cos(last), by = y2 - head * Math.sin(last); // where the head begins
  const sx = wing * -Math.sin(last), sy = wing * Math.cos(last);
  const group = add("g", { opacity: 0.82 });
  add("path", {
    d: `M ${x0} ${y0} ${knight ? `L ${cx} ${cy}` : ""} L ${bx} ${by}`,
    fill: "none", stroke: "#f2a30f", "stroke-width": size * 0.16
  }, group);
  add("polygon", { points: `${bx + sx},${by + sy} ${x2},${y2} ${bx - sx},${by - sy}`, fill: "#f2a30f" }, group);
}

function unpaint() {
  document.querySelectorAll("[data-marked]").forEach(square => {
    square.style.boxShadow = "";
    delete square.dataset.marked;
  });
}

function draw() {
  if (!svg) {
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("style", "position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:30");
    document.body.appendChild(svg);
  }
  svg.replaceChildren();
  unpaint();
  // An inset shadow sits above the wood but underneath the piece, so only the square turns red
  for (const name of squares) {
    const square = find(name);
    if (!square) continue;
    square.style.boxShadow = "inset 0 0 0 100px rgba(235, 97, 80, 0.8)";
    square.dataset.marked = "true";
  }
  for (const key of arrows) arrow(...key.split("-"));
  if (from && over && over !== from) arrow(from, over);
}

const toggle = (set, key) => (set.has(key) ? set.delete(key) : set.add(key));

export function clearMarks() {
  squares.clear();
  arrows.clear();
  from = over = null;
  unpaint();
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
