import PlanBadge from "./PlanBadge";
import PlayerTags from "./PlayerTags";
import { usePerks } from "./perks";
import { useState } from "react";
import Avatar from "./Avatar";
import Flag from "./Flag";
import { PLAN_NAMES, usePlan } from "./plan";

const Icon = ({ d }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9aa0a6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const PATHS = {
  bot: "M12 4v4M5 8h14v11H5zM9 13h.01M15 13h.01M2 12v4M22 12v4",
  play: "M7 4l12 8-12 8z",
  puzzles: "M4 8h5a3 3 0 1 1 6 0h5v5a3 3 0 1 0 0 6v1H4z",
  tournaments: "M7 4h10v5a5 5 0 0 1-10 0zM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 14v5M8 20h8",
  learn: "M3 5c4-2 6-1 9 1 3-2 5-3 9-1v14c-4-2-6-1-9 1-3-2-5-3-9-1zM12 6v14",
  analysis: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5",
  leaderboard: "M4 20v-7h4v7M10 20V4h4v16M16 20v-11h4v11",
  profile: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-8 15-8 16 0"
};
const BELL = "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0";
// Solid cog with a hole in the middle
const Gear = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="#9aa0a6" aria-hidden="true"><path d="M19.14 12.94a7 7 0 0 0 0-1.88l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7 7 0 0 0-1.62-.94l-.36-2.54a.5.5 0 0 0-.49-.42h-3.84a.5.5 0 0 0-.49.42l-.36 2.54c-.59.24-1.13.56-1.62.94l-2.39-.96a.5.5 0 0 0-.61.22L2.67 8.84a.5.5 0 0 0 .12.64l2.03 1.58a7 7 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.12.22.39.3.61.22l2.39-.96c.49.38 1.03.7 1.62.94l.36 2.54c.05.24.24.42.49.42h3.84c.25 0 .45-.18.49-.42l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.49 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64zM12 15.5a3.500 3.500 0 1 1 0-7 3.500 3.500 0 0 1 0 7z" /></svg>;

export default function SideBar({ profile, loggedIn, active, onSelect }) {
  const [open, setOpen] = useState("");
  const plan = usePlan();
  const perks = usePerks(profile?.id);
  // [view, label, icon, disabled, extra view that highlights it]
  const links = [[loggedIn ? "online" : "bots", "Play", "play"], ["bots", "Play Bot", "bot"], ["puzzles", "Puzzles", "puzzles"],
    ["tournaments", "Tournaments", "tournaments", true], ["openings", "Learn", "learn"],
    ["history", "Analysis", "analysis", !loggedIn], ["leaderboard", "Leaderboards", "leaderboard", !profile], ["profile", "Profile", "profile", !profile]];
  return (
    <nav className="side">
      <button className="home" aria-label="Main menu" onClick={() => onSelect("menu")}><img src="/logo.png" alt="1Chess" /></button>
      {links.map(([to, label, icon, off, also]) => <button key={label} className={to === active || also === active ? "on" : ""} disabled={off} title={icon === "tournaments" ? "Coming soon" : undefined} onClick={() => onSelect(to)}><Icon d={PATHS[icon]} />{label}</button>)}
      <div className="foot">
        {open && <div className="notes" role="status">No notifications yet.</div>}
        {profile && (
          <button className="me" onClick={() => onSelect("profile")}>
            <Avatar profile={profile} size={36} />
            <span><b>{profile.username} <PlayerTags id={profile.id} /></b><small>{profile.elo} ELO <Flag code={profile.country} id={profile.id} /></small></span>
          </button>
        )}
        <div className="tools">
          <button aria-label="Notifications" aria-expanded={open === "bell"} onClick={() => setOpen(open === "bell" ? "" : "bell")}><Icon d={BELL} /></button>
          <button aria-label="Settings" onClick={() => onSelect("settings")}><Gear /></button>
          {plan && plan !== "free"
            ? <button className="member" aria-label={`Your plan: ${PLAN_NAMES[plan]}`} onClick={() => onSelect("pricing")}><PlanBadge plan={plan} color={perks?.badge_color} size={30} /></button>
            : <button className="upgrade" onClick={() => onSelect("pricing")}>Upgrade</button>}
        </div>
      </div>
    </nav>
  );
}
