import Avatar from "./Avatar";
import Flag from "./Flag";
import PlayerTags from "./PlayerTags";

// The bot is a knight drawn in the same white outline style as the 1Chess rook
function Knight() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" role="img" aria-label="Knight" style={{ flexShrink: 0 }}>
      <rect width="44" height="44" rx="8" fill="#131416" />
      <path d="M11 37H33V33H31C31 28 34 25 34 19C34 12 29 8 23 8L21 4L18 9C14 11 12 16 8 21L11 26L16 23L21 22C20 27 13 29 14 33H11Z" transform="translate(2.2 1.6) scale(0.92)" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="22" cy="15" r="1.8" fill="#fff" />
    </svg>
  );
}

export default function BotPlayer({ bot, profile, elo }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "10px 0", textAlign: "left" }}>
      {bot ? <Knight /> : <Avatar profile={profile} size={44} />}
      <div>
        <div style={{ fontWeight: "bold" }}>
          {bot ? "Stockfish" : profile?.username ?? "You"} {!bot && <PlayerTags id={profile?.id} />} {!bot && <Flag code={profile?.country} id={profile?.id} />}
        </div>
        {elo != null && <div style={{ color: "#aaa", fontSize: 14 }}>{elo} ELO</div>}
      </div>
    </div>
  );
}
