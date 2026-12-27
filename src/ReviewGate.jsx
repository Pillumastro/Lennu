import { useState, useEffect } from "react";
import { Chess } from "chess.js";
import { claimReview, DAILY_REVIEWS } from "./reviewLimit";
import { openPricing } from "./plan";
import "./review.css";

// Game review and analysis both come through here, so the daily limit is checked once.
// A game counts once a day, however you open it.
export default function ReviewGate({ pgn, title, onClose, children }) {
  const [access, setAccess] = useState(null);
  useEffect(() => {
    let active = true;
    const game = new Chess();
    game.loadPgn(pgn || "");
    const moves = game.history().join(" ");
    // A game with no moves has nothing to review, so it costs nothing
    Promise.resolve(moves ? claimReview(moves) : { allowed: true, left: null })
      .then(result => { if (active) setAccess(result); });
    return () => { active = false; };
  }, [pgn]);

  if (access?.allowed) return children(access.left);
  return (
    <div className="rv">
      <header>
        <h2>{title}</h2>
        <button onClick={onClose}>Close</button>
      </header>
      <div className="rv-limit" role="status">
        {access ? <>
          <h3>You’ve used your {DAILY_REVIEWS} free game reviews today</h3>
          <p>New ones unlock at midnight UTC. Games you already opened today stay open to you.</p>
          <p>Chess Plus and Chess Premium have no daily limit.</p>
          <button className="rv-upgrade" onClick={openPricing}>See plans</button>
        </> : <p>Loading…</p>}
      </div>
    </div>
  );
}
