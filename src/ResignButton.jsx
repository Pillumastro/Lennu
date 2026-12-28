import { useState } from "react";
import { getPref } from "./prefs";

const base = { color: "white", border: "none", padding: 13, borderRadius: 7, cursor: "pointer", fontSize: 16 };

// Asks before resigning. The question appears where the button was, not over the board.
export default function ResignButton({ onResign, disabled, style, children = "Resign" }) {
  const [asking, setAsking] = useState(false);

  if (!asking || disabled) {
    return (
      <button style={{ ...base, background: "#81b64c", ...style, ...(disabled ? { opacity: 0.45, cursor: "default" } : null) }}
        disabled={disabled} onClick={() => (getPref("confirmResign") ? setAsking(true) : onResign())}>
        {children}
      </button>
    );
  }
  return (
    <div role="alertdialog" aria-label="Confirm resignation" style={{ margin: "10px auto 0", maxWidth: 280 }}>
      <p style={{ margin: "0 0 8px" }}>Are you sure you want to resign?</p>
      <div style={{ display: "flex", gap: 8 }}>
        <button style={{ ...base, flex: 1, background: "#c0453f" }} onClick={() => { setAsking(false); onResign(); }}>Yes, resign</button>
        <button style={{ ...base, flex: 1, background: "#343a40" }} onClick={() => setAsking(false)}>Cancel</button>
      </div>
    </div>
  );
}
