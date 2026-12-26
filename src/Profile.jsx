import Avatar from "./Avatar";
import Flag, { CountrySelect } from "./Flag";
import Logo from "./Logo";
import ProfileEditor from "./ProfileEditor";
import { useState } from "react";
import { supabase } from "./supabase";

const field = { display: "block", width: "100%", boxSizing: "border-box", padding: 13, margin: "8px 0 6px", borderRadius: 7, border: "1px solid #444", background: "#111315", color: "white", fontSize: 16, fontFamily: "inherit" };
const button = { background: "#81b64c", color: "white", border: "none", padding: 13, borderRadius: 7, cursor: "pointer", width: "100%", fontSize: 16, marginTop: 12 };
const note = { color: "#aaa", fontSize: 14, margin: "0 0 16px" };
const day = date => new Date(date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export default function Profile({ profile, onSaved, onBack }) {
  const [name, setName] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const nextChange = profile.username_changed_at && new Date(new Date(profile.username_changed_at).getTime() + 30 * 86400000);
  const locked = nextChange > new Date();

  async function saveCountry(country) {
    const { data, error } = await supabase.from("profiles")
      .update({ country: country || null }).eq("id", profile.id).select("*").single();
    if (error) return setMessage(error.message);
    onSaved(data);
    setMessage("Country saved.");
  }

  async function save(e) {
    e.preventDefault();
    const username = name.trim();
    if (username !== profile.username && !window.confirm(`Change your name to ${username}? You cannot change it again for 30 days.`)) return;
    setSaving(true);
    setMessage("");
    const { data, error } = await supabase.rpc("update_profile", { new_username: username, new_bio: bio.trim() });
    setSaving(false);
    if (error) return setMessage(error.message);
    onSaved(data);
    setMessage("Profile saved.");
  }

  if (editing) return <ProfileEditor profile={profile} onSaved={onSaved} onClose={() => setEditing(false)} />;

  return (
    <div style={{ minHeight: "100vh", background: "#111315", color: "white", fontFamily: "Arial, sans-serif", padding: 25 }}>
      <div style={{ maxWidth: 520, margin: "0 auto 12px" }}><Logo onHome={onBack} /></div>
      <form onSubmit={save} style={{ maxWidth: 520, margin: "auto", background: "#1c2023", padding: 28, borderRadius: 12 }}>
        <div style={{ textAlign: "center" }}>
          <Avatar profile={profile} size={120} />
          <button type="button" style={{ ...button, marginBottom: 12 }} onClick={() => setEditing(true)}>Edit Profile Picture</button>
        </div>
        <h2>{profile.username} <Flag code={profile.country} /></h2>
        <p style={{ color: "#81b64c" }}>{profile.elo} ELO</p>
        {profile.joined_at && <p style={note}>Joined {day(profile.joined_at)}</p>}

        <label>Username
          <input style={{ ...field, opacity: locked ? 0.5 : 1 }} value={name} disabled={locked} required
            pattern="[A-Za-z0-9_]{3,16}" maxLength={16} onChange={e => setName(e.target.value)} />
        </label>
        <p style={note}>{locked ? `You can change your name again on ${day(nextChange)}.` : "You can change your name once every 30 days."}</p>

        <label>Country
          <CountrySelect value={profile.country ?? ""} onChange={saveCountry} style={{ ...field, marginBottom: 16 }} />
        </label>

        <label>Bio
          <textarea style={{ ...field, resize: "vertical" }} rows={4} maxLength={200} value={bio} onChange={e => setBio(e.target.value)} />
        </label>
        <p style={note}>{bio.length}/200</p>

        <button style={button} disabled={saving}>{saving ? "Saving..." : "Save profile"}</button>
        {message && <p style={{ color: "#f0c674" }}>{message}</p>}
        <button type="button" style={{ ...button, background: "#343a40" }} onClick={onBack}>Back to menu</button>
      </form>
    </div>
  );
}
