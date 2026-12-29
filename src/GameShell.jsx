import SideBar from "./SideBar";
import { css } from "./Home";
import { getPref } from "./prefs";

// Keeps the side menu next to a game
const shell = `
.dash.game { --side: 184px; }
@media (min-width: 701px) and (max-width: 960px) { .dash.game { --side: 88px; } }
.dash.game main { padding: 0; max-width: none; }
.game-page { flex: 1; min-width: 0; }
@media (max-width: 700px) { .dash.game { --side: 0px; } .game-page { padding-bottom: 72px; } }
`;

export default function GameShell({ profile, loggedIn, active, onSelect, playing, children }) {
  // Focus mode: no side menu while a game is being played
  const focus = playing && getPref("focus");
  return (
    <div className="dash game" style={focus ? { "--side": "0px" } : undefined}>
      <style>{css + shell}</style>
      {!focus && <SideBar profile={profile} loggedIn={loggedIn} active={active} onSelect={onSelect} />}
      <div className="game-page">{children}</div>
    </div>
  );
}
