import Avatar from "./Avatar";
import Flag from "./Flag";

// A flat cartoon robot, drawn here so there is no image file to load
function Robot() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" role="img" aria-label="Robot" style={{ borderRadius: "50%", flexShrink: 0 }}>
      <rect width="44" height="44" fill="#3d6f9e" />
      <path d="M22 13V7" stroke="#dfe7ee" strokeWidth="2.5" />
      <circle cx="22" cy="6.5" r="3" fill="#ffcc4d" />
      <rect x="5" y="20" width="5" height="10" rx="2" fill="#9fb3c4" />
      <rect x="34" y="20" width="5" height="10" rx="2" fill="#9fb3c4" />
      <rect x="9" y="13" width="26" height="25" rx="7" fill="#dfe7ee" />
      <circle cx="17" cy="23" r="3.6" fill="#22303c" />
      <circle cx="27" cy="23" r="3.6" fill="#22303c" />
      <rect x="15" y="30" width="14" height="3.5" rx="1.75" fill="#22303c" />
    </svg>
  );
}

export default function BotPlayer({ bot, profile, elo }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "10px 0", textAlign: "left" }}>
      {bot ? <Robot /> : <Avatar profile={profile} size={44} />}
      <div>
        <div style={{ fontWeight: "bold" }}>
          {bot ? "Stockfish" : profile?.username ?? "You"} {!bot && <Flag code={profile?.country} />}
        </div>
        {elo != null && <div style={{ color: "#aaa", fontSize: 14 }}>{elo} ELO</div>}
      </div>
    </div>
  );
}
