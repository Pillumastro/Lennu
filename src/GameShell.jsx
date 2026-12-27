import SideBar from "./SideBar";
import { css } from "./Home";

// Keeps the side menu next to a game
const shell = `
.dash.game { --side: 200px; }
.dash.game main { padding: 0; max-width: none; }
.game-page { flex: 1; min-width: 0; }
@media (max-width: 700px) { .dash.game { --side: 0px; } .game-page { padding-bottom: 72px; } }
`;

export default function GameShell({ profile, loggedIn, active, onSelect, children }) {
  return (
    <div className="dash game">
      <style>{css + shell}</style>
      <SideBar profile={profile} loggedIn={loggedIn} active={active} onSelect={onSelect} />
      <div className="game-page">{children}</div>
    </div>
  );
}
