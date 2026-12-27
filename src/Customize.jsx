import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import Avatar from "./Avatar";
import PlanBadge from "./PlanBadge";
import Banner from "./Banner";
import Flag, { FLAG_STYLES } from "./Flag";
import { PLAN_NAMES, openPricing, usePlan } from "./plan";
import { BADGE_COLOURS, EMOJIS, PREMIUM_BADGES, refreshPerks, usePerks } from "./perks";

const MAX_GIF = 2 * 1024 * 1024;
const TABS = ["Badge", "Emoji", "Motion", "Picture", "Banner"];
// The two GIF uploads: where the file goes and which saved field points to it
const GIFS = {
  picture: { bucket: "avatar-gifs", field: "gif_path" },
  banner: { bucket: "banner-gifs", field: "banner_path" }
};

export default function Customize({ profile, onClose }) {
  const plan = usePlan();
  const saved = usePerks(profile.id);
  const [draft, setDraft] = useState(null);
  const [files, setFiles] = useState({}); // newly picked files: { picture: { file, url }, banner: ... }
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("Badge");
  const [message, setMessage] = useState("");
  const paid = plan === "plus" || plan === "premium", premium = plan === "premium";
  const values = { ...saved, ...draft };
  const set = change => { setDraft({ ...draft, ...change }); setMessage(""); };

  const urls = useRef(new Set());
  useEffect(() => () => urls.current.forEach(url => URL.revokeObjectURL(url)), []);

  async function pickGif(kind, e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_GIF) return setMessage("That GIF is larger than 2 MB.");
    // Check the first bytes too, because a renamed file can claim to be a GIF
    const header = await file.slice(0, 6).text();
    if (file.type !== "image/gif" || !/^GIF8[79]a$/.test(header)) return setMessage("Please choose a GIF file.");
    setMessage("");
    const url = URL.createObjectURL(file);
    urls.current.add(url);
    setFiles(old => ({ ...old, [kind]: { file, url } }));
  }

  function removeGif(kind) {
    setFiles(old => ({ ...old, [kind]: undefined }));
    set({ [GIFS[kind].field]: null });
  }

  async function save() {
    setBusy(true);
    setMessage("");
    const paths = { picture: values.gif_path ?? null, banner: values.banner_path ?? null };
    const uploaded = {};
    try {
      for (const kind of Object.keys(GIFS)) {
        if (!files[kind]) continue;
        const path = `${profile.id}/${Date.now()}.gif`;
        const result = await supabase.storage.from(GIFS[kind].bucket).upload(path, files[kind].file, { contentType: "image/gif" });
        if (result.error) throw result.error;
        uploaded[kind] = paths[kind] = path;
      }
      const { error } = await supabase.rpc("save_perks", {
        p_badge_color: values.badge_color ?? null, p_theme: null, p_emoji: values.emoji ?? null,
        p_ring: premium && !!values.ring, p_background: false, p_gif_path: paths.picture
      });
      if (error) throw error;
      delete uploaded.picture; // now in use, so never delete it below
      const banner = await supabase.rpc("set_profile_gif", { p_kind: "banner", p_path: paths.banner });
      if (banner.error) throw banner.error;
      delete uploaded.banner;
      const flag = await supabase.rpc("set_flag_style", { p_style: values.flag_style ?? null });
      if (flag.error) throw flag.error;
      // Tidy up GIFs that are no longer used
      for (const kind of Object.keys(GIFS)) {
        const bucket = supabase.storage.from(GIFS[kind].bucket);
        const { data } = await bucket.list(profile.id);
        const old = (data ?? []).map(f => `${profile.id}/${f.name}`).filter(p => p !== paths[kind]);
        if (old.length) await bucket.remove(old);
      }
      setDraft(null);
      setFiles({});
      refreshPerks(profile.id);
      setMessage("Saved.");
    } catch (error) {
      for (const [kind, path] of Object.entries(uploaded)) await supabase.storage.from(GIFS[kind].bucket).remove([path]);
      refreshPerks(profile.id);
      setMessage(error.message);
    }
    setBusy(false);
  }

  const preview = { plan, ring: premium && !!values.ring, gif_path: values.gif_path, gif_url: files.picture?.url };
  const changed = draft !== null || Object.values(files).some(Boolean);
  const locked = tab === "Motion" ? !premium : !paid;

  const gifTab = (kind, hint) => <>
    <p className="cz-hint">{hint}</p>
    <div className="cz-picks">
      <label className={`cz-small cz-file${paid ? "" : " off"}`}>
        {files[kind] || values[GIFS[kind].field] ? "Replace GIF" : "Choose GIF"}
        <input type="file" accept="image/gif" disabled={!paid || busy} onChange={e => pickGif(kind, e)} />
      </label>
      {paid && (files[kind] || values[GIFS[kind].field]) && <button className="cz-small" disabled={busy} onClick={() => removeGif(kind)}>Remove</button>}
    </div>
  </>;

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
          <div className="cz-art">
            {paid && <Banner path={values.banner_path} url={files.banner?.url} height="100%" />}
          </div>
          <div className="cz-who">
            <Avatar profile={profile} size={88} perks={preview} />
            <div className="cz-name">{profile.username} {paid && <PlanBadge plan={plan} color={values.badge_color} size={22} />} {values.emoji} <Flag code={profile.country} look={paid ? values.flag_style ?? null : null} /></div>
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
            {tab === "Emoji" && <>
              <p className="cz-hint">One emoji next to your name.</p>
              <div className="cz-picks">
                {square("none", "No emoji", !values.emoji, !paid, () => set({ emoji: null }), "∅")}
                {EMOJIS.map(e => square(e, e, values.emoji === e, !paid, () => set({ emoji: e }), e))}
              </div>
              <p className="cz-hint" style={{ marginTop: 18 }}>{profile.country ? "Animate your country flag." : "Choose your country in Edit profile to use an animated flag."}</p>
              {profile.country && <div className="cz-picks">
                {[[null, "Plain"], ...Object.entries(FLAG_STYLES)].map(([id, label]) => (
                  <button key={label} className="cz-flag" aria-pressed={(values.flag_style ?? null) === id} disabled={!paid} onClick={() => set({ flag_style: id })}>
                    <Flag code={profile.country} look={id} />{label}
                  </button>
                ))}
              </div>}
            </>}
            {tab === "Motion" && <>
              {toggle("ring", "Animated ring", "A turning gold ring around your picture")}
            </>}
            {tab === "Picture" && gifTab("picture", "Use a GIF as your profile picture, up to 2 MB.")}
            {tab === "Banner" && gifTab("banner", "Use a GIF as your profile banner, up to 2 MB. Wide images fit best, for example 1200 × 300.")}
          </div>
          <div className="cz-bar">
            <span role="status">{message || (plan && locked ? (paid ? "Part of Chess Premium" : "Part of Chess Plus and Premium") : "")}</span>
            {plan && locked && <button className="cz-small" onClick={openPricing}>See plans</button>}
            {paid && <button className="cz-save" disabled={!changed || busy || !saved} onClick={save}>{busy ? "Saving..." : "Save changes"}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
