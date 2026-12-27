import Avatar from "./Avatar";
import Flag from "./Flag";
import PlayerTags from "./PlayerTags";
import BotChip from "./BotChip";

export default function BotPlayer({ bot, profile, elo }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "10px 0", textAlign: "left" }}>
      {bot ? <BotChip elo={elo} /> : <Avatar profile={profile} size={44} />}
      <div>
        <div style={{ fontWeight: "bold" }}>
          {bot ? "Stockfish" : profile?.username ?? "You"} {!bot && <PlayerTags id={profile?.id} />} {!bot && <Flag code={profile?.country} id={profile?.id} />}
        </div>
        {elo != null && <div style={{ color: "#aaa", fontSize: 14 }}>{elo} ELO</div>}
      </div>
    </div>
  );
}
