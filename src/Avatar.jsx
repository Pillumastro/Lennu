import { useState } from "react";
import { supabase } from "./supabase";
import { PRESETS } from "./avatarData";
import { gifUrl, usePerks } from "./perks";
import "./perks.css";

// perks: leave out to show the player's saved perks, pass null for the plain picture
export default function Avatar({ profile, size = 40, perks: override }) {
  const saved = usePerks(override === undefined ? profile?.id : null);
  const perks = override === undefined ? saved : override;
  const ring = perks?.ring && size >= 32;
  const pad = ring ? Math.max(2, Math.round(size / 24)) : 0;
  const picture = <Picture profile={profile} size={size - pad * 2} gif={perks?.gif_url ?? (perks?.gif_path ? gifUrl(perks.gif_path) : "")} />;
  return ring ? <span className="perk-ring" style={{ padding: pad }}>{picture}</span> : picture;
}

function Picture({ profile, size, gif }) {
  const [failed, setFailed] = useState("");
  const path = profile?.avatar_path;
  const normal = path ? supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl : "";
  const url = gif && failed !== gif ? gif : normal;
  const preset = PRESETS.find(p => p.id === profile?.avatar_preset) ?? PRESETS[0];
  const style = {
    width: size, height: size, borderRadius: "50%", flexShrink: 0,
    display: "inline-flex", justifyContent: "center", alignItems: "center",
    verticalAlign: "middle", overflow: "hidden", lineHeight: 1
  };
  const label = `${profile?.username ?? "Player"}'s picture`;

  if (url && failed !== url) {
    return <img src={url} alt={label} onError={() => setFailed(url)} style={{ ...style, objectFit: "cover" }} />;
  }
  return (
    <span role="img" aria-label={label}
      style={{ ...style, background: preset.bg, color: preset.fg, fontSize: size * 0.65 }}>
      {preset.piece + "\uFE0E"}
    </span>
  );
}
