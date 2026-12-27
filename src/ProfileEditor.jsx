import { useState, useEffect, useRef } from "react";
import { supabase } from "./supabase";
import Logo from "./Logo";
import Avatar from "./Avatar";
import { usePerks } from "./perks";
import { PRESETS } from "./avatarData";

const VIEW = 260; // size of the crop circle
const OUTPUT = 512; // size of the saved picture
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

const btn = { background: "#81b64c", color: "white", border: "none", borderRadius: 7, padding: "12px 18px", cursor: "pointer", fontSize: 16 };
const grey = { ...btn, background: "#343a40" };

function toBlob(canvas, type) {
  return new Promise(resolve => canvas.toBlob(resolve, type, 0.9));
}

async function cropImage({ img, zoom, x, y }) {
  const scale = (VIEW / Math.min(img.naturalWidth, img.naturalHeight)) * zoom;
  const side = VIEW / scale;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = OUTPUT;
  const ctx = canvas.getContext("2d");
  const draw = () => ctx.drawImage(img,
    img.naturalWidth / 2 - x / scale - side / 2,
    img.naturalHeight / 2 - y / scale - side / 2,
    side, side, 0, 0, OUTPUT, OUTPUT);
  draw();
  let blob = await toBlob(canvas, "image/webp");
  // Some browsers cannot write WebP, so use JPG there
  if (blob?.type !== "image/webp") {
    ctx.fillStyle = "#1c2023";
    ctx.fillRect(0, 0, OUTPUT, OUTPUT);
    draw();
    blob = await toBlob(canvas, "image/jpeg");
  }
  if (!blob) throw new Error("Could not process this picture.");
  return blob;
}

// Deletes every file in the user's folder except the one in use
async function removeOldFiles(userId, keep) {
  const bucket = supabase.storage.from("avatars");
  const { data, error } = await bucket.list(userId);
  if (error) return console.error("Old picture cleanup:", error.message);
  const old = data.map(f => `${userId}/${f.name}`).filter(path => path !== keep);
  if (!old.length) return;
  const result = await bucket.remove(old);
  if (result.error) console.error("Old picture cleanup:", result.error.message);
}

export default function ProfileEditor({ profile, onSaved, onClose }) {
  // choice: null = keep current, { preset }, { remove }, or an uploaded image
  const [choice, setChoice] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const drag = useRef(null);
  const input = useRef(null);
  const url = choice?.url;
  const perks = usePerks(profile.id);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  function pickFile(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    if (!TYPES.includes(file.type)) return setError("Please choose a JPG, PNG or WebP picture.");
    if (file.size > MAX_BYTES) return setError("That picture is larger than 5 MB.");
    const next = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => setChoice({ url: next, img, zoom: 1, x: 0, y: 0 });
    img.onerror = () => {
      URL.revokeObjectURL(next);
      setError("That file could not be opened as a picture.");
    };
    img.src = next;
  }

  // Changes zoom or position while keeping the circle covered
  function adjust(change) {
    setChoice(old => {
      if (!old?.img) return old;
      const next = { ...old, ...change(old) };
      const scale = (VIEW / Math.min(next.img.naturalWidth, next.img.naturalHeight)) * next.zoom;
      const maxX = Math.max(0, (next.img.naturalWidth * scale - VIEW) / 2);
      const maxY = Math.max(0, (next.img.naturalHeight * scale - VIEW) / 2);
      next.x = Math.min(maxX, Math.max(-maxX, next.x));
      next.y = Math.min(maxY, Math.max(-maxY, next.y));
      return next;
    });
  }

  function pointerMove(e) {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    drag.current = { x: e.clientX, y: e.clientY };
    adjust(c => ({ x: c.x + dx, y: c.y + dy }));
  }

  function keyMove(e) {
    const step = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
    if (!step) return;
    e.preventDefault();
    adjust(c => ({ x: c.x + step[0], y: c.y + step[1] }));
  }

  async function save() {
    setSaving(true);
    setError("");
    const bucket = supabase.storage.from("avatars");
    let uploaded = null;
    try {
      const fields = { avatar_path: null, avatar_preset: choice.preset ?? null };
      if (choice.img) {
        const blob = await cropImage(choice);
        uploaded = `${profile.id}/${Date.now()}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
        const result = await bucket.upload(uploaded, blob, { contentType: blob.type });
        if (result.error) throw result.error;
        fields.avatar_path = uploaded;
      }
      const { data, error } = await supabase.from("profiles")
        .update(fields).eq("id", profile.id).select("*").single();
      if (error) throw error;
      await removeOldFiles(profile.id, data.avatar_path).catch(console.error);
      onSaved(data);
      onClose();
    } catch (e) {
      if (uploaded) await bucket.remove([uploaded]);
      setError("Could not save: " + e.message);
      setSaving(false);
    }
  }

  const preview = !choice ? profile
    : { ...profile, avatar_path: null, avatar_preset: choice.preset ?? null };
  const scale = choice?.img
    ? (VIEW / Math.min(choice.img.naturalWidth, choice.img.naturalHeight)) * choice.zoom : 1;

  return (
    <div style={{ minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 20, boxSizing: "border-box" }}>
      <div style={{ display: "flex", marginBottom: 12 }}><Logo onHome={onClose} /></div>
      <div style={{ maxWidth: 420, margin: "auto" }}>
        <h2 style={{ color: "white", marginBottom: 20 }}>Edit Profile Picture</h2>
        {perks?.gif_path && <p style={{ color: "#aaa" }}>Others see your GIF instead of this picture. Remove it in Customize to change that.</p>}

        {choice?.img ? (
          <>
            <div tabIndex={0} role="application" aria-label="Crop area. Drag or use the arrow keys to move the picture."
              onKeyDown={keyMove}
              onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY }; }}
              onPointerMove={pointerMove}
              onPointerUp={() => { drag.current = null; }}
              onPointerCancel={() => { drag.current = null; }}
              style={{ width: VIEW, height: VIEW, margin: "auto", borderRadius: "50%", overflow: "hidden", position: "relative", cursor: "grab", touchAction: "none", boxShadow: "0 0 0 3px #81b64c" }}>
              <img src={choice.url} alt="" draggable={false} style={{
                position: "absolute", maxWidth: "none",
                width: choice.img.naturalWidth * scale, height: choice.img.naturalHeight * scale,
                left: (VIEW - choice.img.naturalWidth * scale) / 2 + choice.x,
                top: (VIEW - choice.img.naturalHeight * scale) / 2 + choice.y
              }} />
            </div>
            <label style={{ display: "block", marginTop: 16, color: "#aaa" }}>
              Zoom
              <input type="range" min="1" max="3" step="0.01" value={choice.zoom}
                onChange={e => { const zoom = Number(e.target.value); adjust(() => ({ zoom })); }}
                style={{ width: "100%", accentColor: "#81b64c" }} />
            </label>
            <p style={{ color: "#aaa", fontSize: 14 }}>Drag the picture to position it.</p>
          </>
        ) : (
          <Avatar profile={preview} size={VIEW} perks={null} />
        )}

        <input ref={input} type="file" accept={TYPES.join(",")} onChange={pickFile} style={{ display: "none" }} />
        <button style={{ ...btn, width: "100%", marginTop: 20 }} disabled={saving} onClick={() => input.current.click()}>
          Upload a picture
        </button>
        <p style={{ color: "#aaa", fontSize: 14, marginTop: 6 }}>JPG, PNG or WebP, up to 5 MB</p>

        <p style={{ margin: "20px 0 10px" }}>Or choose an avatar</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
          {PRESETS.map(p => (
            <button key={p.id} aria-label={p.name} aria-pressed={choice?.preset === p.id} disabled={saving}
              onClick={() => { setError(""); setChoice({ preset: p.id }); }}
              style={{ background: "#1c2023", border: `2px solid ${choice?.preset === p.id ? "#81b64c" : "transparent"}`, borderRadius: 10, padding: "8px 0", cursor: "pointer" }}>
              <Avatar profile={{ avatar_preset: p.id }} size={52} />
            </button>
          ))}
        </div>

        {(profile.avatar_path || profile.avatar_preset) && (
          <button style={{ ...grey, marginTop: 16 }} disabled={saving} onClick={() => setChoice({ remove: true })}>
            Remove current picture
          </button>
        )}

        {error && <p role="alert" style={{ color: "#f0c674", marginTop: 14 }}>{error}</p>}

        <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
          <button style={{ ...grey, flex: 1 }} disabled={saving} onClick={onClose}>Cancel</button>
          <button style={{ ...btn, flex: 1, opacity: !choice || saving ? 0.5 : 1 }} disabled={!choice || saving} onClick={save}>
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
