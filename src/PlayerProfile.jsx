import { useEffect } from "react";
import Avatar from "./Avatar";
import Flag from "./Flag";

const back = { position: "fixed", inset: 0, background: "#000a", display: "flex", justifyContent: "center", alignItems: "center", padding: 20, zIndex: 10 };
const card = { background: "#1c2023", color: "white", borderRadius: 14, padding: 28, width: "100%", maxWidth: 320, textAlign: "center", fontFamily: "Arial, sans-serif" };

// Public profile of one player
export default function PlayerProfile({ player, onClose, onEdit }) {
  useEffect(() => {
    const onKey = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div style={back} onClick={onClose}>
      <div role="dialog" aria-modal="true" style={card} onClick={e => e.stopPropagation()}>
        <Avatar profile={player} size={120} />
        <h2 style={{ color: "white", margin: "14px 0 4px" }}>{player.username} <Flag code={player.country} /></h2>
        <p style={{ color: "#81b64c", fontSize: 22 }}>{player.elo} ELO</p>
        {player.bio && <p style={{ color: "#aaa", marginTop: 8 }}>{player.bio}</p>}
        <p style={{ color: "#aaa", marginTop: 8 }}>
          {player.wins ?? 0} wins · {player.losses ?? 0} losses · {player.draws ?? 0} draws
        </p>
        {onEdit && (
          <button onClick={onEdit} style={{ display: "block", width: "100%", marginTop: 18, background: "#81b64c", color: "white", border: "none", borderRadius: 7, padding: 12, cursor: "pointer", fontSize: 16 }}>
            Edit Profile Picture
          </button>
        )}
        <button onClick={onClose} style={{ marginTop: 18, background: "#343a40", color: "white", border: "none", borderRadius: 7, padding: "12px 24px", cursor: "pointer", fontSize: 16 }}>
          Close
        </button>
      </div>
    </div>
  );
}
