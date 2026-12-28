import PlanBadge from "./PlanBadge";
import PlayerTags from "./PlayerTags";
import { usePerks } from "./perks";
import { useState } from "react";
import Avatar from "./Avatar";
import Flag from "./Flag";
import NavIcon from "./NavIcon";
import { PLAN_NAMES, usePlan } from "./plan";

const Icon = ({ d }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9aa0a6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const BELL = "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0";
// Solid cog with a hole in the middle
const Gear = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="#9aa0a6" aria-hidden="true"><path d="M19.14 12.94a7 7 0 0 0 0-1.88l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7 7 0 0 0-1.62-.94l-.36-2.54a.5.5 0 0 0-.49-.42h-3.84a.5.5 0 0 0-.49.42l-.36 2.54c-.59.24-1.13.56-1.62.94l-2.39-.96a.5.5 0 0 0-.61.22L2.67 8.84a.5.5 0 0 0 .12.64l2.03 1.58a7 7 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.12.22.39.3.61.22l2.39-.96c.49.38 1.03.7 1.62.94l.36 2.54c.05.24.24.42.49.42h3.84c.25 0 .45-.18.49-.42l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.49 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64zM12 15.5a3.500 3.500 0 1 1 0-7 3.500 3.500 0 0 1 0 7z" /></svg>;

export default function SideBar({ profile, loggedIn, active, onSelect }) {
  const [open, setOpen] = useState("");
  const plan = usePlan();
  const perks = usePerks(profile?.id);
  const links = [["online", "Play online", !loggedIn], ["bots", "Bots"], ["puzzles", "Puzzles"], ["openings", "Openings"], ["ranking", "Global Rating", !loggedIn],
    ["history", "History", !loggedIn], ["stats", "Stats", !loggedIn], ["profile", "Profile", !profile]];

  return (
    <nav className="side">
      <button className="home" aria-label="Main menu" onClick={() => onSelect("menu")}><img src="/logo.png" alt="1Chess" /></button>
      {links.map(([to, label, off]) => <button key={to} className={to === active ? "on" : ""} disabled={off} onClick={() => onSelect(to)}><NavIcon name={to} />{label}</button>)}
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
