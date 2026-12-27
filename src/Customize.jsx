import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import Avatar from "./Avatar";
import PlanBadge from "./PlanBadge";
import { PLAN_NAMES, openPricing, usePlan } from "./plan";
import { BADGE_COLOURS, EMOJIS, PREMIUM_BADGES, THEMES, cardLook, refreshPerks, usePerks } from "./perks";

const MAX_GIF = 2 * 1024 * 1024;
const TABS = ["Badge", "Board", "Emoji", "Motion", "Picture"];

export default function Customize({ profile, onClose }) {
  const plan = usePlan();
  const saved = usePerks(profile.id);
  const [draft, setDraft] = useState(null);
  const [gif, setGif] = useState(null); // a newly picked file: { file, url }
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("Badge");
  const [message, setMessage] = useState("");
  const input = useRef(null);
  const paid = plan === "plus" || plan === "premium", premium = plan === "premium";
  const values = draft ?? saved ?? {};
  const set = change => { setDraft({ ...values, ...change }); setMessage(""); };

  useEffect(() => () => { if (gif) URL.revokeObjectURL(gif.url); }, [gif]);

  function pickGif(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.type !== "image/gif") return setMessage("Please choose a GIF file.");
    if (file.size > MAX_GIF) return setMessage("That GIF is larger than 2 MB.");
    setMessage("");
    setGif({ file, url: URL.createObjectURL(file) });
  }

  async function save() {
    setBusy(true);
    setMessage("");
    const bucket = supabase.storage.from("avatar-gifs");
    let path = premium ? values.gif_path ?? null : null;
    let uploaded = null;
    try {
      if (premium && gif) {
        uploaded = path = `${profile.id}/${Date.now()}.gif`;
        const result = await bucket.upload(path, gif.file, { contentType: "image/gif" });
        if (result.error) throw result.error;
      }
      const { error } = await supabase.rpc("save_perks", {
        p_badge_color: values.badge_color ?? null, p_theme: values.theme ?? null, p_emoji: values.emoji ?? null,
        p_ring: premium && !!values.ring, p_background: premium && !!values.background, p_gif_path: path
      });
      if (error) throw error;
      // Tidy up GIFs that are no longer used
      if (premium) {
        const { data } = await bucket.list(profile.id);
        const old = (data ?? []).map(f => `${profile.id}/${f.name}`).filter(p => p !== path);
        if (old.length) await bucket.remove(old);
      }
      setDraft(null);
      setGif(null);
      refreshPerks(profile.id);
      setMessage("Saved.");
    } catch (error) {
      if (uploaded) await bucket.remove([uploaded]);
      setMessage(error.message);
    }
    setBusy(false);
  }

  const preview = { plan, ring: premium && !!values.ring, gif_path: premium ? values.gif_path : null, gif_url: gif?.url };
  const look = cardLook({ theme: values.theme, background: premium && values.background });
  const changed = draft !== null || gif !== null;
  const locked = tab === "Motion" || tab === "Picture" ? !premium : !paid;

  const square = (key, label, on, off, pick, children) => (
    <button key={key} className="cz-sq" aria-label={label} title={label} aria-pressed={on} disabled={off} onClick={pick}>{children}</button>
  );
  const toggle = (key, title, text) => (
    <button className="cz-switch" role="switch" aria-checked={!!values[key]} disabled={!premium} onClick={() => set({ [key]: !values[key] })}>
      <span><b>{title}</b><small>{text}</small></span><i />
    </button>
  );

  return (
    <div className="cz">
      <div className="cz-top">
        <h2>Customize profile</h2>
        <button className="cz-link" onClick={onClose}>← Back</button>
      </div>
      <div className="cz-studio">
        <div className="cz-card">
          <div className={`cz-art ${look.className ?? ""}`} style={look.style} />
          <div className="cz-who">
            <Avatar profile={profile} size={88} perks={preview} />
            <div className="cz-name">{profile.username} {paid && <PlanBadge plan={plan} color={values.badge_color} size={22} />} {values.emoji}</div>
            <div className="cz-elo">{profile.elo} ELO</div>
            <div className="cz-plan">{PLAN_NAMES[plan] ?? ""}</div>
          </div>
          <div className="cz-files" aria-hidden="true">{[..."abcdefgh"].map(f => <span key={f}>{f}</span>)}</div>
        </div>

        <div className="cz-panel">
          <div className="cz-tabs" role="tablist">
            {TABS.map(t => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}</button>)}
          </div>
          <div className="cz-body" role="tabpanel">
            {tab === "Badge" && <>
              <p className="cz-hint">The star shown next to your name. Gold and red are Premium.</p>
              <div className="cz-picks">{Object.keys(BADGE_COLOURS).map(name => square(name, `${name} badge`, values.badge_color === name,
                !paid || (PREMIUM_BADGES.includes(name) && !premium), () => set({ badge_color: name }), <PlanBadge plan="plus" color={name} size={24} />))}</div>
            </>}
            {tab === "Board" && <>
              <p className="cz-hint">Board squares behind your profile.</p>
              <div className="cz-picks">
                {square("none", "No colour", !values.theme, !paid, () => set({ theme: null }), "∅")}
                {Object.entries(THEMES).map(([name, colour]) => square(name, name[0].toUpperCase() + name.slice(1), values.theme === name,
                  !paid, () => set({ theme: name }), <span className="cz-chip" style={{ "--c": colour }} />))}
              </div>
            </>}
            {tab === "Emoji" && <>
              <p className="cz-hint">One emoji next to your name.</p>
              <div className="cz-picks">
                {square("none", "No emoji", !values.emoji, !paid, () => set({ emoji: null }), "∅")}
                {EMOJIS.map(e => square(e, e, values.emoji === e, !paid, () => set({ emoji: e }), e))}
              </div>
            </>}
            {tab === "Motion" && <>
              {toggle("ring", "Animated ring", "A turning gold ring around your picture")}
              {toggle("background", "Moving board", "Your board squares drift across the card")}
            </>}
            {tab === "Picture" && <>
              <p className="cz-hint">Use a GIF as your profile picture, up to 2 MB.</p>
              <input ref={input} type="file" accept="image/gif" hidden onChange={pickGif} />
              <div className="cz-picks">
                <button className="cz-small" disabled={!premium} onClick={() => input.current.click()}>Choose GIF</button>
                {(gif || values.gif_path) && premium && <button className="cz-small" onClick={() => { setGif(null); set({ gif_path: null }); }}>Remove</button>}
              </div>
            </>}
          </div>
          <div className="cz-bar">
            <span role="status">{message || (plan && locked ? (paid ? "Part of Chess Premium" : "Part of Chess Plus and Premium") : "")}</span>
            {plan && locked && <button className="cz-small" onClick={openPricing}>See plans</button>}
            {paid && <button className="cz-save" disabled={!changed || busy} onClick={save}>{busy ? "Saving..." : "Save changes"}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
