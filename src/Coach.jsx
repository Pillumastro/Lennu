import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import { chance } from "./classify";
import { usePlan, openPricing } from "./plan";
import { supabase } from "./supabase";
import { useTyped, Part } from "./Typed";

const TABS = ["Opening", "Strategy", "Endgame"];
const average = list => Math.round(list.reduce((a, b) => a + b, 0) / list.length);

// [what went wrong, what to focus on next]
const ADVICE = {
  mate: ["I saw you let your opponent get a forced checkmate.", "Before you move, check every check your opponent can give."],
  missedMate: ["You had a checkmate and did not see it.", "Look at all your checks first."],
  hung: ["You left pieces or pawns where they could be taken.", "Before you move, ask: what can my opponent take now?"],
  missed: ["You missed chances to take your opponent's pieces.", "Look at all your captures before you choose."],
  threw: ["You were winning but let the advantage slip.", "When you are ahead, trade pieces and stay safe."],
  positional: ["Some of your moves made your position a bit weaker.", "Before you move, find your worst piece and give it a better square."]
};

function analyse(moves, evals, color) {
  const mine = c => color === "w" ? c : 1 - c;
  const sign = color === "w" ? 1 : -1;
  const scores = [[], [], []], counts = [{}, {}, {}];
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
    counts[phase][kind] = (counts[phase][kind] || 0) + 1;
  });
  const all = scores.flat();
  const sorted = list => Object.keys(list).sort((a, b) => list[b] - list[a]);
  return {
    weakBy: counts.map(sorted),
    accuracy: all.length ? average(all) : null,
    phases: scores.map(s => s.length ? average(s) : null),
    weak: sorted(counts.reduce((all, c) => { for (const k in c) all[k] = (all[k] || 0) + c[k]; return all; }, {})),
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
        localStorage.setItem(KEY, JSON.stringify([...others, { game, accuracy: report.accuracy, weak: report.weak }].slice(-30)));
      } catch { /* storage blocked */ }
      if (active) setPast(others.slice(-10));
    });
    return () => { active = false; };
  }, [report, game]);
  return past;
}

const say = n => n >= 85 ? "You played this part really well." : n >= 72 ? "You played this part well." : n >= 58 ? "This part was a bit shaky." : "This part was hard for you.";

// What the rook says for one button: [sentences, what to focus on]
function explain(tab, report, color) {
  const { phases, weakBy, opening, queenEarly, castled, developed, length } = report;
  const phase = TABS.indexOf(tab), score = phases[phase];
  if (score == null) return [[phase === 2 ? "This game did not reach an endgame, so I can't judge it yet." : "This game was too short for me to judge this part."],
    phase === 2 ? "Learn the basics: bring your king to the middle and push your passed pawns." : "Play a longer game and ask me again."];
  const lines = [say(score)];
  const problem = weakBy[phase][0];
  if (phase === 0) {
    const edge = (color === "w" ? 1 : -1) * (opening.mate != null ? (chance(opening) > 0.5 ? 1000 : -1000) : opening.cp);
    lines.push(edge > 60 ? "After the opening you were ahead." : edge < -60 ? "After the opening you were behind." : "After the opening the game was even.");
    if (queenEarly) lines.push("Your queen came out early, where it can be chased around.");
    if (length >= 10 && developed < 3) lines.push("Your knights and bishops were slow to join the game.");
    if (length >= 12 && !castled) lines.push("You did not castle, so your king was less safe.");
  }
  if (problem) lines.push(ADVICE[problem][0]);
  else lines.push("I found no big mistakes here.");
  const focus = problem ? ADVICE[problem][1]
    : phase === 0 && queenEarly ? "Bring out knights and bishops before your queen."
    : phase === 0 && length >= 10 && developed < 3 ? "Bring out your knights and bishops early."
    : phase === 0 && length >= 12 && !castled ? "Castle early to keep your king safe."
    : ["Keep doing this: control the middle, develop, castle.", "Keep making a plan before each move.", "Keep your king active and push passed pawns."][phase];
  return [lines, focus];
}

// note is what the coach says about the selected move; without one he sums up the game
export default function Coach({ moves, evals, color, ready, note }) {
  const plan = usePlan();
  const premium = plan === "premium";
  const [tab, setTab] = useState(null);
  const report = useMemo(() => premium && ready && moves.length ? analyse(moves, evals, color) : null, [premium, ready, moves, evals, color]);
  useEffect(() => setTab(null), [note?.text]); // moving on returns to the move
  const talking = note && !tab;
  const game = moves.map(m => m.san).join(" ");
  const past = useHistory(report?.accuracy != null ? report : null, game);

  let lines = [], focus;
  if (!premium) lines = ["I can coach you after every game with Chess Premium."];
  else if (!report) lines = ["Give me a moment, I'm still looking at your game."];
  else if (report.accuracy == null) lines = [];
  else if (tab) [lines, focus] = explain(tab, report, color);
  else {
    const { accuracy, weak } = report;
    const usual = past?.length ? average(past.map(g => g.accuracy)) : null;
    lines = [accuracy >= 85 ? "Great game!" : accuracy >= 72 ? "Good game!" : accuracy >= 58 ? "Not bad, but you can do better." : "Tough game. Let's learn from it."];
    if (usual != null) lines.push(accuracy >= usual + 4 ? "You played better than usual." : accuracy <= usual - 4 ? "You played worse than usual." : "You played about as well as usual.");
    const repeated = weak.find(k => past && past.filter(g => g.weak.includes(k)).length >= Math.max(2, past.length / 2));
    const main = repeated ?? weak[0];
    if (repeated) lines.push("I keep seeing the same problem in your games.");
    if (main) lines.push(ADVICE[main][0]);
    focus = main ? ADVICE[main][1] : "Keep it up and try a stronger opponent.";
    lines.push("Press a button and I'll explain more.");
  }

  const n = useTyped([...lines, focus ?? ""].join("\n"));
  if (!note && (!plan || !moves.length || (report && report.accuracy == null))) return null;
  // Where each sentence begins in the typed text
  const from = i => lines.slice(0, i).join("\n").length + (i ? 1 : 0);

  const button = { flex: 1, padding: "9px 4px", borderRadius: 8, border: "1px solid #3a4046", cursor: "pointer", fontWeight: "bold" };
  return (
    <div style={{ margin: "10px 0", textAlign: "left" }}>
      <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
        <img src="/favicon.svg" alt="1Chess rook" style={{ width: 48, height: 48, flexShrink: 0 }} />
        <div aria-live="polite" style={{ flex: 1, background: "#f2f0ea", color: "#1c1f22", borderRadius: "4px 14px 14px 14px", padding: "4px 14px" }}>
          {talking ? <>
            <p style={{ margin: "8px 0", display: "flex", justifyContent: "space-between", gap: 8 }}><b>{note.title}</b>{note.score && <b>{note.score}</b>}</p>
            <p style={{ margin: "8px 0", whiteSpace: "pre-line" }}>{note.text}</p>
          </> : <>
          {lines.map((line, i) => <p key={line} style={{ margin: "8px 0" }}><Part text={line} n={n - from(i)} /></p>)}
          {focus && <p style={{ margin: "8px 0" }}><b style={{ visibility: n > from(lines.length) ? "visible" : "hidden" }}>Focus next:</b> <Part text={focus} n={n - from(lines.length)} /></p>}
          </>}
        </div>
      </div>
      {!premium && !talking && <button onClick={openPricing} style={{ ...button, width: "100%", marginTop: 8 }}>See Premium</button>}
      {report && <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        {TABS.map(name => <button key={name} aria-pressed={tab === name} onClick={() => setTab(tab === name ? null : name)}
          style={{ ...button, background: tab === name ? "#81b64c" : "#2b3035", color: tab === name ? "#111" : "#fff" }}>{name}</button>)}
      </div>}
    </div>
  );
}
