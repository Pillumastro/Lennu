import PlanBadge from "./PlanBadge";
import Logo from "./Logo";
import { PLAN_NAMES, usePlan } from "./plan";
import "./pricing.css";

// No payments yet: the upgrade buttons stay off until Stripe is connected
const PLANS = [
  { id: "free", price: "€0", line: "A complete game of chess", features: [
    "Unlimited online play", "All 13 Stockfish levels", "3 full game reviews a day", "All your game history"] },
  { id: "plus", price: "€2.99", line: "Study without limits", features: [
    "Everything in Free", "Unlimited game reviews", "Opening explanations",
    ["Advanced stats and graphs"], "GIF picture and banner, badge colours and name emoji", ["More daily puzzles"]] },
  { id: "premium", price: "€4.99", line: "A plan to improve", features: [
    "Everything in Plus", "Animated picture ring", ["Deep Stockfish analysis"], ["Accuracy and weakness reports"],
    ["Opening statistics"], ["Analysis archive and PGN downloads"], ["Improvement dashboard"]] }
];

const Y = true, N = false, S = "Soon";
const ROWS = [
  ["Unlimited online play", Y, Y, Y],
  ["13 Stockfish levels", Y, Y, Y],
  ["ELO rating and profile", Y, Y, Y],
  ["Full game history", Y, Y, Y],
  ["Basic statistics", Y, Y, Y],
  ["Opening library", Y, Y, Y],
  ["Game reviews and analysis", "3 a day", "Unlimited", "Unlimited"],
  ["Opening explanations", N, Y, Y],
  ["Friends and clubs", S, S, S],
  ["Achievements", S, S, S],
  ["Daily puzzles", S, S, S],
  ["3 board themes", S, S, S],
  ["Advanced stats and graphs", N, S, S],
  ["History filters", N, S, S],
  ["More board and piece themes", N, S, S],
  ["Badge colours and emoji", N, Y, Y],
  ["GIF profile picture and banner", N, Y, Y],
  ["Animated country flag", N, Y, Y],
  ["Animated picture ring", N, N, Y],
  ["Opening explorer", N, S, S],
  ["More daily puzzles", N, S, S],
  ["Deep Stockfish analysis", N, N, S],
  ["Opening statistics", N, N, S],
  ["Accuracy and performance reports", N, N, S],
  ["Weakness analysis", N, N, S],
  ["Analysis archive", N, N, S],
  ["PGN downloads", N, N, S],
  ["Improvement dashboard", N, N, S],
  ["Advanced puzzle modes", N, N, S],
  ["Exclusive customisation", N, N, S]
];

const cell = value => value === Y ? <span className="pr-yes" role="img" aria-label="Included">✓</span>
  : value === N ? <span className="pr-no" role="img" aria-label="Not included">–</span>
  : <span className={value === S ? "pr-soon" : undefined}>{value}</span>;

export default function Pricing({ loggedIn, onBack }) {
  const plan = usePlan();
  return (
    <div className="pr">
      <div className="pr-wrap">
        <header>
          <Logo onHome={onBack} />
          <button className="pr-back" onClick={onBack}>Back</button>
        </header>
        <h1>Choose your plan</h1>
        <p className="pr-intro">Payments aren’t open yet. Features marked “Soon” are still being built.</p>
        <div className="pr-cards">
          {PLANS.map(p => (
            <section key={p.id} className={`pr-card${p.id === "plus" ? " featured" : ""}`}>
              <h2><PlanBadge plan={p.id} size={28} /> {PLAN_NAMES[p.id]}</h2>
              <div className="pr-price">{p.price}{p.id !== "free" && <small> / month</small>}</div>
              <p>{p.line}</p>
              <ul>
                {p.features.map(f => Array.isArray(f)
                  ? <li key={f[0]} className="later">{f[0]} <span className="pr-soon">Soon</span></li>
                  : <li key={f}>{f}</li>)}
              </ul>
              {plan === p.id ? <div className="pr-current">Your plan</div>
                : p.id !== "free" && <button disabled>Upgrade – coming soon</button>}
            </section>
          ))}
        </div>
        {!loggedIn && <p className="pr-intro">Paid plans will need an account.</p>}
        <h2 className="pr-compare">Compare all features</h2>
        <table>
          <thead><tr><th>Feature</th><th>Free</th><th>Plus</th><th>Premium</th></tr></thead>
          <tbody>{ROWS.map(([name, ...values]) => (
            <tr key={name}><th scope="row">{name}</th>{values.map((v, i) => <td key={i}>{cell(v)}</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
