import { useState } from "react";
import { bannerUrl } from "./perks";

// A player's GIF banner. Shows nothing if there is none or it cannot load.
export default function Banner({ path, url, height, style }) {
  const [failed, setFailed] = useState("");
  const src = url || (path ? bannerUrl(path) : "");
  if (!src || failed === src) return null;
  return <img src={src} alt="" onError={() => setFailed(src)}
    style={{ display: "block", width: "100%", height, objectFit: "cover", ...style }} />;
}
