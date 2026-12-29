import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import { chance } from "./classify";
import { usePlan, openPricing } from "./plan";
import { supabase } from "./supabase";

const PHASES = ["Opening", "Middlegame", "Endgame"];
const average = list => Math.round(list.reduce((a, b) => a + b, 0) / list.length);
const grade = n => n >= 85 ? "very good" : n >= 72 ? "good" : n >= 58 ? "shaky" : "poor";

const ADVICE = {
  mate: ["You allowed a forced mate", "Before every move, check which checks your opponent will have."],
  missedMate: ["You missed a forced mate", "Look at every check first, even ones that give up a piece."],
  hung: ["You left pieces or pawns to be taken", "Before letting go, ask: what can my opponent capture now?"],
  missed: ["You missed good captures", "Each turn, look through all your captures before choosing."],
  threw: ["You let a winning position slip", "When ahead, trade pieces and stop your opponent's threats first."],
  positional: ["Some moves slowly weakened your position", "Improve your worst piece and avoid pawn moves without a reason."]
};

function analyse(moves, evals, color) {
  const mine = c => color === "w" ? c : 1 - c;
  const sign = color === "w" ? 1 : -1;
  const scores = [[], [], []], counts = {}, key = [];
  let queenEarly = false, castled = false;
  const developed = new Set();
  moves.forEach((m, i) => {
    if (m.color !== color) return;
    const number = Math.floor(i / 2) + 1;
    const pieces = m.before.split(" ")[0].replace(/[^qrbnQRBN]/g, "").length;
    const phase = pieces <= 6 ? 2 : number <= 10 ? 0 : 1;
    const before = mine(chance(evals[i])), after = mine(chance(evals[i + 1]));
    const loss = Math.max(0, before - after);
    scores[phase].push(Math.max(0, Math.min(100, 103.17 * Math.exp(-4.354 * loss) - 3.17)));
    if (/[kq]/.test(m.flags)) castled = true;
    if (number <= 7 && m.piece === "q") queenEarly = true;
    if (number <= 10 && (m.piece === "n" || m.piece === "b")) developed.add(m.to);
    if (loss < 0.1) return;
    const best = evals[i].best, reply = evals[i + 1].best;
    const captures = (fen, lan) => !!lan && lan !== "(none)" && !!new Chess(fen).get(lan.slice(2, 4));
    const kind = evals[i + 1].mate * sign < 0 ? "mate"
      : evals[i].mate * sign > 0 ? "missedMate"
      : captures(m.after, reply) ? "hung"
      : best !== m.lan && captures(m.before, best) ? "missed"
      : before >= 0.75 && after <= 0.55 ? "threw" : "positional";
    counts[kind] = (counts[kind] || 0) + 1;
    key.push({ ply: i + 1, number, san: m.san, loss });
  });
  const all = scores.flat();
  return {
    accuracy: all.length ? average(all) : null,
    phases: scores.map(s => s.length ? average(s) : null),
    weak: Object.entries(counts).sort((a, b) => b[1] - a[1]),
    key: key.sort((a, b) => b.loss - a.loss).slice(0, 3),
    opening: evals[Math.min(20, moves.length)],
    queenEarly, castled, developed: developed.size, length: Math.ceil(moves.length / 2)
  };
}

// Earlier coach reports on this device, for comparing games
function useHistory(report, game) {
  const [past, setPast] = useState(null);
  useEffect(() => {
    if (!report) return;
    let active = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      const KEY = `1chess-coach-${session?.user.id ?? "guest"}`;
      let saved = [];
      try { saved = JSON.parse(localStorage.getItem(KEY)) || []; } catch { /* storage blocked */ }
      const others = saved.filter(g => g.game !== game);
      try {
        localStorage.setItem(KEY, JSON.stringify([...others, { game, accuracy: report.accuracy, weak: report.weak.map(w => w[0]) }].slice(-30)));
      } catch { /* storage blocked */ }
      if (active) setPast(others.slice(-10));
    });
    return () => { active = false; };
  }, [report, game]);
  return past;
}

export default function Coach({ moves, evals, color, ready, onPick }) {
  const plan = usePlan();
  const premium = plan === "premium";
  const report = useMemo(() => premium && ready && moves.length ? analyse(moves, evals, color) : null, [premium, ready, moves, evals, color]);
  const game = moves.map(m => m.san).join(" ");
  const past = useHistory(report?.accuracy != null ? report : null, game);

  if (!plan || !moves.length) return null;
  const box = { background: "#1c1f22", border: "1px solid #c9a227", borderRadius: 10, padding: 14, margin: "10px 0", textAlign: "left" };
  if (!premium) return (
    <div style={box}>
      <strong>Coach report</strong>
      <p>Get your strengths, weaknesses and what to practise next with Chess Premium.</p>
      <button onClick={openPricing}>See Premium</button>
    </div>
  );
  if (!report) return <div style={box}><strong>Coach report</strong><p>Ready when the analysis finishes.</p></div>;
  if (report.accuracy == null) return null;

  const { accuracy, phases, weak, key, opening, queenEarly, castled, developed, length } = report;
  const edge = (color === "w" ? 1 : -1) * (opening.mate != null ? (chance(opening) > 0.5 ? 1000 : -1000) : opening.cp);
  const usual = past?.length ? average(past.map(g => g.accuracy)) : null;
  const repeated = weak.find(([k]) => past && past.filter(g => g.weak.includes(k)).length >= Math.max(2, past.length / 2));
  const habits = [
    queenEarly && "Your queen came out early. Develop knights and bishops first.",
    length >= 10 && developed < 3 && "Few knights and bishops were developed in the first 10 moves.",
    length >= 12 && !castled && "You did not castle. Get your king safe early."
  ].filter(Boolean);

  return (
    <div style={box}>
      <strong>Coach report: you played {grade(accuracy)} ({accuracy}% accuracy)</strong>
      {past && <p>{usual == null ? "This is your first coach report. Review more games to see your progress."
        : accuracy >= usual + 4 ? `Better than usual. Your recent average is ${usual}%.`
        : accuracy <= usual - 4 ? `Below your usual level. Your recent average is ${usual}%.`
        : `About your usual level (${usual}%).`}</p>}
      {PHASES.map((name, i) => phases[i] != null && <div key={name}>{name}: <b>{grade(phases[i])}</b> ({phases[i]}%)</div>)}
      <p>{edge > 60 ? "You came out of the opening ahead." : edge < -60 ? "You came out of the opening behind." : "The opening left an even game."}</p>
      {weak.length ? <>
        <b>What to work on</b>
        <ul>{weak.slice(0, 3).map(([k, n]) => <li key={k}>{ADVICE[k][0]} ({n}×). {ADVICE[k][1]}</li>)}</ul>
      </> : <p>No big mistakes. Nicely done.</p>}
      {repeated && <p>This keeps happening in your games: <b>{ADVICE[repeated[0]][0].toLowerCase()}</b>. Practise this first.</p>}
      {habits.length > 0 && <ul>{habits.map(h => <li key={h}>{h}</li>)}</ul>}
      {key.length > 0 && <div>Replay these moments: {key.map(k => <button key={k.ply} onClick={() => onPick(k.ply)} style={{ marginRight: 6 }}>Move {k.number}: {k.san}</button>)}</div>}
    </div>
  );
}
