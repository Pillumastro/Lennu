import { useState } from "react";
import Avatar from "./Avatar";
import Flag from "./Flag";
import NavIcon from "./NavIcon";

const Icon = ({ d }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9aa0a6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const BELL = "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0";
const GEAR = "M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.100 2.100M4.9 19.1L7 17M17 7l2.100-2.100";

export default function SideBar({ profile, loggedIn, active, onSelect, onLogout }) {
  const [open, setOpen] = useState(false);
  const links = [["online", "Play online", !loggedIn], ["bots", "Bots"], ["board", "Practice"], ["openings", "Openings"],
    ["history", "History", !loggedIn], ["stats", "Stats", !loggedIn], ["profile", "Profile", !profile]];

  return (
    <nav className="side">
      <button className="home" aria-label="Main menu" onClick={() => onSelect("menu")}><img src="/logo.png" alt="1Chess" /></button>
      {links.map(([to, label, off]) => <button key={to} className={to === active ? "on" : ""} disabled={off} onClick={() => onSelect(to)}><NavIcon name={to} />{label}</button>)}
      <button onClick={onLogout}><NavIcon name="logout" />{loggedIn ? "Log out" : "Exit guest"}</button>
      <div className="foot">
        {open && <div className="notes" role="status">No notifications yet.</div>}
        {profile && (
          <button className="me" onClick={() => onSelect("profile")}>
            <Avatar profile={profile} size={44} />
            <span><b>{profile.username}</b><small>{profile.elo} ELO <Flag code={profile.country} /></small></span>
          </button>
        )}
        <div className="tools">
          <button aria-label="Notifications" aria-expanded={open} onClick={() => setOpen(!open)}><Icon d={BELL} /></button>
          <button aria-label="Settings" onClick={() => onSelect("settings")}><Icon d={GEAR} /></button>
        </div>
      </div>
    </nav>
  );
}
