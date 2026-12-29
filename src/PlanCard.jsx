// The plan box on the Settings page: animated diamond and pieces for Premium, a shiny plus for Plus.
import { PLAN_NAMES, openPricing } from "./plan";
import "./plan-card.css";

// Restarts the diamond's flip each time it is tapped
function flip(e) {
  const gem = e.currentTarget;
  gem.classList.remove("pc-flip");
  void gem.offsetWidth;
  gem.classList.add("pc-flip");
}

function Cast() {
  return (
    <div className="pc-cast">
    <button type="button" className="pc-piece" aria-label="Pawn"><svg viewBox="0 0 52 64"><g className="pc-p" fill="#f4efe2"><circle cx="26" cy="24" r="14"/><path d="M19 36h14l8 22H11z"/><rect x="8" y="56" width="36" height="8" rx="3"/><path d="M21 22v3M31 22v3M20 30q6 6 12 0" stroke="#222" strokeWidth="3" strokeLinecap="round" fill="none"/></g></svg></button>
    <button type="button" className="pc-piece" aria-label="King"><svg viewBox="0 0 52 64"><g className="pc-k" fill="#ffc94a"><path d="M23 0h6v5h5v5h-5v6h-6v-6h-5V5h5z"/><path d="M12 16h28l-5 20 6 22H11l6-22z"/><rect x="8" y="56" width="36" height="8" rx="3"/><path d="M18 25h6M29 24q3-3 6 0M20 32q7 5 13-2" stroke="#3a2405" strokeWidth="3" strokeLinecap="round" fill="none"/></g></svg></button>
    <button type="button" className="pc-piece" aria-label="Knight"><svg viewBox="0 0 52 64"><g className="pc-n" fill="#81b64c"><path d="M13 58c0-14 10-18 12-24L9 38 5 30 23 12V3l10 8c12 6 13 28 8 47z"/><rect x="8" y="56" width="36" height="8" rx="3"/><path d="M20 22l9-2M26 24v2M11 33l7-2" stroke="#10200a" strokeWidth="3" strokeLinecap="round"/></g></svg></button>
    </div>
  );
}

function Diamond() {
  return (
    <button type="button" onClick={flip} className="pc-gem" aria-label="Make the diamond do a flip">
    <svg viewBox="0 0 80 80" aria-hidden="true">
    <ellipse cx="40" cy="74" rx="20" ry="3" fill="#000" opacity=".4"/>
    <defs><linearGradient id="pc-g1" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffe9a0"/><stop offset=".5" stopColor="#ffbd2e"/><stop offset="1" stopColor="#e07b00"/></linearGradient><radialGradient id="pc-g2"><stop stopColor="#ffd666" stopOpacity=".55"/><stop offset="1" stopColor="#ffd666" stopOpacity="0"/></radialGradient></defs>
    <circle cx="40" cy="40" r="46" fill="url(#pc-g2)"/>
    <g className="pc-halo" fill="#ffe28a" opacity=".18"><path d="M40 40L34-6h12zM40 40L86 34v12zM40 40L46 86H34zM40 40L-6 46V34z"/></g>
    <g className="pc-body">
    <clipPath id="pc-c"><path d="M20 14h40l16 20-36 38L4 34z"/></clipPath>
    <path d="M20 14h40l16 20-36 38L4 34z" fill="url(#pc-g1)" stroke="#fff0b8" strokeWidth="1.5" strokeLinejoin="round"/>
    <path d="M20 14h40l-8 20H28z" fill="#ffe28a"/>
    <path d="M4 34l16-20 8 20zM76 34L60 14l-8 20z" fill="#ffcf4d"/>
    <path d="M4 34h24l12 38zM76 34H52L40 72z" fill="#e88a00" opacity=".75"/>
    <path d="M28 34h24L40 72z" fill="url(#pc-g1)"/>
    <g clipPath="url(#pc-c)"><path className="pc-shine" d="M14 0h12L6 80H-6z" fill="#fff" opacity=".6"/></g>
    <g fill="#3a2405"><ellipse cx="31" cy="39" rx="4.5" ry="5.5"/><g className="pc-wink"><ellipse cx="49" cy="39" rx="4.5" ry="5.5"/><circle cx="50.5" cy="37" r="1.7" fill="#fff"/></g><circle cx="32.5" cy="37" r="1.7" fill="#fff"/></g>
    <g fill="none" stroke="#3a2405" strokeWidth="2.5" strokeLinecap="round"><path d="M26 31q5-3 10-1"/><path className="pc-brow" d="M44 29q5-3 11 0"/></g>
    <g fill="#ff6b4a" opacity=".45"><ellipse cx="23" cy="47" rx="4" ry="2.5"/><ellipse cx="57" cy="46" rx="4" ry="2.5"/></g>
    <path d="M31 47q11 3 20-3q-2 14-12 13q-6-1-8-10z" fill="#3a2405"/>
    <path d="M33 48.5q9 2 16-2.500l-1 3.500q-7 4-14 2z" fill="#fff"/>
    <path className="pc-glint" d="M46 43l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill="#fff"/>
    </g>
    <path className="pc-spark" d="M8 6l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>
    <path className="pc-spark" d="M72 2l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>
    <path className="pc-spark" d="M74 52l1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>
    </svg>
    </button>
  );
}

function Plus() {
  return (
    <svg className="pc-plus" viewBox="0 0 80 80" aria-hidden="true"><g><path d="M31 10h18v21h21v18H49v21H31V49H10V31h21z" fill="#81b64c" stroke="#d5f5b4" strokeWidth="3" strokeLinejoin="round"/><path d="M35 14h10v5H35zM14 35h17v5H14z" fill="#fff" opacity=".45"/><clipPath id="pc-pc2"><path d="M31 10h18v21h21v18H49v21H31V49H10V31h21z"/></clipPath><g clipPath="url(#pc-pc2)"><path className="pc-shine" style={{ animationDuration: "2s" }} d="M14 0h14L8 80H-6z" fill="#fff" opacity=".7"/></g></g>
    <path className="pc-spark" d="M12 6l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/><path className="pc-spark" d="M68 8l1.5 5 5 1.5-5 1.5-1.5 5-1.5-5-5-1.5 5-1.5z"/><path className="pc-spark" d="M68 56l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg>
  );
}

export default function PlanCard({ plan }) {
  return (
    <div className="pc-wrap">
      {plan === "premium" && <Cast />}
      <section className={`pc-card pc-${plan || "loading"}`}>
        {plan === "premium" && <Diamond />}
        {plan === "plus" && <Plus />}
        <div>
          <small>Your plan</small>
          <strong>{plan ? PLAN_NAMES[plan] : "…"}</strong>
        </div>
        <button type="button" className="pc-see" onClick={openPricing}>{plan === "free" ? "Upgrade" : "See plans"}</button>
      </section>
    </div>
  );
}
