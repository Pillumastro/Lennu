import "./eloRank.css";

// Each rank runs from min up to (not including) end; Queen is the top rank
const RANKS = [
  { name: "Pawn", min: 100, end: 500 },
  { name: "Knight", min: 500, end: 1100 },
  { name: "Bishop", min: 1100, end: 1800 },
  { name: "Rook", min: 1800, end: 2600 },
  { name: "Queen", min: 2600, end: 2800 }
];

const FOOT = "V43H9V38L14 34.5";
const SIDE = " L34 34.5L39 38";
const SHAPES = {
  Pawn: "M20 22H15V18H19L16.5 13L19 6L24 3.5L29 6L31.5 13L29 18H33V22H28L30 30" + SIDE + FOOT + "L18 30L20 22Z",
  Knight: "M14 34.5L17 27L23 21L15 24L12 26.5L8 22L11 17L18 10L18.5 3L24 8L28 5.5L36 13L38 23L34 34.5L39 38" + FOOT + "Z",
  Bishop: "M24 2L27 5.5L25.5 8L33 16L34 23L29 29L33 30V33H29" + SIDE + FOOT + "L19 33H15V30L19 29L14 23L15 16L22.5 8L21 5.5Z",
  Rook: "M9 5H15V10H21V5H27V10H33V5H39V17L34 21V34.5L39 38V43H9V38L14 34.5V21L9 17Z",
  Queen: "M15 28L4 9L16 19V5L22 18L24 2L26 18L32 5V19L44 9L33 28L30 31L34 34.5L39 38" + FOOT + "L18 31Z"
};

// Stencil cut: two slices taken out of a solid piece
function RankIcon({ name }) {
  const id = `rank-cut-${name}`;
  return (
    <svg width="60" height="60" viewBox="0 0 48 48" role="img" aria-label={name}>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">
        <rect width="48" height="48" fill="#fff" />
        <path d="M0 36.5L48 32.5" stroke="#000" strokeWidth="2.2" />
        <path d="M27 0L19 48" stroke="#000" strokeWidth="1.8" />
      </mask>
      <path d={SHAPES[name]} fill="#fff" mask={`url(#${id})`} />
    </svg>
  );
}

export default function EloRank({ elo }) {
  let i = RANKS.length - 1;
  while (i > 0 && elo < RANKS[i].min) i--;
  const rank = RANKS[i], next = RANKS[i + 1];

  return (
    <section className="elo-rank" aria-label="Your Elo rank">
      <div className="elo-rank-top">
        <RankIcon name={rank.name} />
        <div className="elo-rank-name">
          <b>{rank.name}</b>
          <small>{next ? `${next.min - elo} Elo to ${next.name}` : "Top rank"}</small>
        </div>
        <div className="elo-rank-number">
          <b>{elo}</b>
          <small>Your Elo</small>
        </div>
      </div>
      <div className="elo-rank-bar" aria-hidden="true">
        {RANKS.map(r => {
          const pct = Math.max(0, Math.min(100, (elo - r.min) / (r.end - r.min) * 100));
          return <i key={r.name} style={{ background: `linear-gradient(90deg, #3b82f6 ${pct}%, #3a4356 ${pct}%)` }} />;
        })}
      </div>
      <div className="elo-rank-bar elo-rank-labels" aria-hidden="true">
        {RANKS.map(r => <span key={r.name} className={r === rank ? "on" : ""}>{r.name}</span>)}
      </div>
    </section>
  );
}
