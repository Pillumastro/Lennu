import { useState } from "react";
import { supabase } from "./supabase";
import { PRESETS } from "./avatarData";

export default function Avatar({ profile, size = 40 }) {
  const [failed, setFailed] = useState("");
  const path = profile?.avatar_path;
  const url = path ? supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl : "";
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
