import Turnstile from "./Turnstile";
import GameShell from "./GameShell";
import Openings, { OpeningName } from "./Openings";
import Avatar from "./Avatar";
import Flag, { CountrySelect } from "./Flag";
import { useState, useEffect } from "react";
import { Chess } from "chess.js";
import { useMoveSound } from "./sounds";
import { useSlide, setSpeed } from "./slide";
import { loadPractice, savePractice, clearSaves } from "./saves";
import { clearMarks } from "./marks";
import Square, { wood, squareProps, castleTarget, lastSide } from "./Square";
import PromotionPicker, { usePromotion, isPromotion } from "./PromotionPicker";
import { supabase } from "./supabase";
import Online from "./Online";
import Bots from "./Bots";
import Puzzles from "./Puzzles";
import Settings from "./Settings";
import Pricing from "./Pricing";
import Profile from "./Profile";
import { Menu, Records } from "./Home";

const pieces = {
  w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
  b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" }
};

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  padding: 13,
  marginTop: 8,
  marginBottom: 18,
  borderRadius: 7,
  border: "1px solid #444",
  background: "#111315",
  color: "white",
  fontSize: 16
};

const buttonStyle = {
  background: "#81b64c",
  color: "white",
  border: "none",
  padding: 13,
  borderRadius: 7,
  cursor: "pointer",
  width: "100%",
  fontSize: 16
};

function currentView() {
  if (window.history.state?.view) return window.history.state.view;
  return new URLSearchParams(window.location.search).has("game") ? "online" : "menu";
}

function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [guest, setGuest] = useState(false);
  const [loading, setLoading] = useState(true);
  const [register, setRegister] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [skill, setSkill] = useState("beginner");
  const [country, setCountry] = useState("");
  const [message, setMessage] = useState("");
  const [captcha, setCaptcha] = useState("");

  const [game, setGame] = useState(loadPractice);
  const [selected, setSelected] = useState(null);
  const [moves, setMoves] = useState([]);
  useMoveSound(game);
  useSlide(game);
  useEffect(() => savePractice(game), [game]);

  const userId = session?.user?.id;
  const [view, setViewState] = useState(currentView);
  useEffect(() => clearMarks, [view]);
  const [promotion, askPromotion, cancelPromotion] = usePromotion(view === "board" ? game.fen() : "");

  // Makes the browser's back and forward arrows move between pages
  useEffect(() => {
    const onPop = () => setViewState(currentView());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function setView(next) {
    if (next === currentView()) return setViewState(next);
    // The menu also drops ?game= from the address
    window.history.pushState({ view: next }, "", next === "menu" ? window.location.pathname : undefined);
    setViewState(next);
  }

  useEffect(() => {
    let active = true;

    async function loadSession() {
      const { data } = await supabase.auth.getSession();

      if (!active) return;

      setSession(data.session);
      setLoading(false);
    }

    loadSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Loads the profile whenever the signed-in user changes
  useEffect(() => {
    setProfile(null);
    if (!userId) return;
    let active = true;

    supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) console.error("Profile loading error:", error.message);
        setProfile(data ?? null);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  async function handleAuth(e) {
    e.preventDefault();
    setMessage("");

    if (!captcha) return setMessage("Please wait for the security check to finish.");

    if (register) {
      const cleanUsername = username.trim();

      if (!/^[A-Za-z0-9_]{3,16}$/.test(cleanUsername)) {
        setMessage("Username must be 3–16 characters using letters, numbers or underscores.");
        return;
      }

      setLoading(true);

      const result = await supabase.auth.signUp({
        email,
        password,
        options: {
          captchaToken: captcha,
          data: {
            username: cleanUsername,
            skill_level: skill,
            country
          }
        }
      });

      setLoading(false);

      if (result.error) {
        setMessage(result.error.message);
        return;
      }

      // New accounts start on Fast, unless this device asks for less motion
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setSpeed(200);

      if (!result.data.session) {
        setMessage("Account created! Check your email to confirm your account.");
      } else {
        setMessage("Account created successfully!");
      }
    } else {
      setLoading(true);

      const result = await supabase.auth.signInWithPassword({
        email,
        password,
        options: { captchaToken: captcha }
      });

      setLoading(false);

      if (result.error) {
        setMessage(result.error.message);
      }
    }
  }

  async function logout() {
    if (session) {
      await supabase.auth.signOut();
    }

    setSession(null);
    setGuest(false);
    setView("menu");
    resetGame();
    clearSaves();
  }

  function playMove(from, to, piece) {
    // Copy with full move history so threefold repetition is detected
    const nextGame = new Chess();
    nextGame.loadPgn(game.pgn());
    nextGame.move({ from, to, promotion: piece });
    setGame(nextGame);
    setSelected(null);
    setMoves([]);
    cancelPromotion();
  }

  function clickSquare(square) {
    if (promotion) return;
    if (selected && isPromotion(game, selected, square)) {
      askPromotion(selected, square);
      setSelected(null);
      setMoves([]);
      return;
    }
    if (selected) {
      try {
        playMove(selected, castleTarget(game, selected, square));
        return;
      } catch {}
    }

    const piece = game.get(square);

    if (piece && piece.color === game.turn()) {
      setSelected(square);
      setMoves(
        game.moves({ square, verbose: true }).map(m => m.to)
      );
    } else {
      setSelected(null);
      setMoves([]);
    }
  }

  function resetGame() {
    setGame(new Chess());
    setSelected(null);
    setMoves([]);
  }

  if (loading) {
    return (
      <div style={{
        background: "#111315",
        color: "white",
        minHeight: "100vh",
        padding: 40
      }}>
        Loading 1Chess...
      </div>
    );
  }

  if (!session && !guest) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "#111315",
        color: "white",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: "Arial, sans-serif",
        padding: 20
      }}>
        <form onSubmit={handleAuth} style={{
          background: "#1c2023",
          padding: 35,
          borderRadius: 14,
          width: "100%",
          maxWidth: 380
        }}>
          <h1 style={{
            color: "#81b64c",
            textAlign: "center"
          }}>
<img src="/logo.png" alt="1Chess" style={{ width: 240 }} />
          </h1>

          <h2 style={{ textAlign: "center" }}>
            {register ? "Create your account" : "Welcome back"}
          </h2>

          <p style={{
            color: "#aaa",
            textAlign: "center"
          }}>
            Chess. Your way.
          </p>

          {register && (
            <>
              <label>Username</label>
              <input
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Choose a username"
                maxLength={16}
                required
                style={inputStyle}
              />

              <label>Country</label>
              <CountrySelect value={country} onChange={setCountry} style={inputStyle} />

              <label>Choose your skill level</label>
              <select
                value={skill}
                onChange={e => setSkill(e.target.value)}
                style={inputStyle}
              >
                <option value="beginner">Beginner — 400 ELO</option>
                <option value="intermediate">Intermediate — 1000 ELO</option>
                <option value="advanced">Advanced — 1600 ELO</option>
              </select>
            </>
          )}

          <label>Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Your email"
            style={inputStyle}
          />

          <label>Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            style={inputStyle}
          />

          <Turnstile onToken={setCaptcha} />

          <button type="submit" style={buttonStyle}>
            {register ? "Sign up" : "Log in"}
          </button>

          {message && (
            <p style={{ color: "#f0c674" }}>
              {message}
            </p>
          )}

          <p style={{
            textAlign: "center",
            color: "#aaa"
          }}>
            {register
              ? "Already have an account?"
              : "New to 1Chess?"}

            <button
              type="button"
              onClick={() => {
                setRegister(!register);
                setMessage("");
              }}
              style={{
                background: "none",
                border: "none",
                color: "#81b64c",
                cursor: "pointer",
                marginLeft: 6
              }}
            >
              {register ? "Log in" : "Sign up"}
            </button>
          </p>

          <button
            type="button"
            onClick={() => setGuest(true)}
            style={{
              ...buttonStyle,
              background: "#343a40",
              marginTop: 12
            }}
          >
            Continue as guest
          </button>
        </form>
      </div>
    );
  }

  if (view === "pricing") {
    return <Pricing loggedIn={!!session} onBack={() => window.history.back()} />;
  }

  if (session && view === "online") {
    return <Online userId={userId} menu={{ profile, loggedIn: true, onSelect: setView }} onExit={() => setView("menu")} />;
  }

  if (session && (view === "history" || view === "stats")) {
    return <Records userId={userId} profile={profile} onSelect={setView} view={view} onBack={() => setView("menu")} />;
  }

  if (session && profile && (view === "profile" || view === "leaderboard")) {
    return <Profile key={view} initialTab={view === "leaderboard" ? "Ratings" : undefined} profile={profile} onSaved={setProfile} onSelect={setView} onLogout={logout} />;
  }

  if (view === "settings") {
    return <Settings onBack={() => setView("menu")} loggedIn={!!session} onLogout={logout} />;
  }

  if (view === "openings") {
    return <Openings onBack={() => setView("menu")} />;
  }

  if (view === "puzzles") {
    return <Puzzles profile={profile} loggedIn={!!session} onSelect={setView} />;
  }

  if (view === "bots") {
    return <Bots profile={profile} menu={{ profile, loggedIn: !!session, onSelect: setView }} onExit={() => setView("menu")} />;
  }

  if (view !== "board") {
    return <Menu profile={profile} loggedIn={!!session} onSelect={setView} onLogout={logout} />;
  }

  const board = game.board();

  return (
    <GameShell profile={profile} loggedIn={!!session} active="board" onSelect={setView}>
    <div style={{
      minHeight: "100vh",
      background: "#111315",
      color: "white",
      fontFamily: "Arial, sans-serif",
      padding: 25
    }}>
      <nav style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        maxWidth: 1100,
        margin: "auto",
        borderBottom: "1px solid #292d30",
        paddingBottom: 18
      }}>
        <span />

        <button
          onClick={logout}
          style={{
            ...buttonStyle,
            width: "auto"
          }}
        >
          {session ? "Log out" : "Exit guest"}
        </button>
      </nav>

      <main style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 50,
        flexWrap: "wrap",
        marginTop: 45
      }}>
        <div>
          <div style={{
            marginBottom: 12,
            color: "#aaa"
          }}>
            Black
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(8, min(calc((100vw - 64px - var(--side, 0px)) / 8), 12vh, 100px))",
            border: "5px solid #262a2d",
            position: "relative",
            width: "fit-content"
          }}>
            {board.flatMap((row, r) =>
              row.map((piece, c) => {
                const square = "abcdefgh"[c] + (8 - r);
                const light = (r + c) % 2 === 0;
                const isSelected = selected === square || promotion?.from === square || promotion?.to === square;
                const isMove = moves.includes(square);

                return (
                  <div
                    key={square}
                    className="cg-wrap"
                    {...squareProps(square, clickSquare, piece?.color === game.turn())}
                    style={{
                      background: wood(light, isSelected, lastSide(game.history({ verbose: true }).at(-1), square)),
                      width: "min(calc((100vw - 64px - var(--side, 0px)) / 8), 12vh, 100px)",
                      height: "min(calc((100vw - 64px - var(--side, 0px)) / 8), 12vh, 100px)",
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      fontSize: "min(8vw, 52px)",
                      cursor: "pointer",
                      position: "relative",
                      touchAction: "none",
                      userSelect: "none",
                      color: piece?.color === "w" ? "#fff" : "#111",
                      textShadow: piece?.color === "w"
                        ? "1px 2px 3px #333"
                        : "none"
                    }}
                  >
                    <Square piece={piece} square={square} index={r * 8 + c} light={light} dot={isMove} />
                  </div>
                );
              })
            )}
            {promotion && <PromotionPicker chess={game} move={promotion} onCancel={cancelPromotion}
              onPick={piece => playMove(promotion.from, promotion.to, piece)} />}
          </div>

          <div style={{
            marginTop: 12,
            color: "#aaa"
          }}>
            White
          </div>
        </div>

        <section style={{
          background: "#1c2023",
          padding: 28,
          borderRadius: 12,
          width: 230
        }}>
          <h2>1Chess</h2>

          {profile && (
            <div style={{ marginBottom: 20 }}>
              <Avatar profile={profile} size={72} />
              <h3>{profile.username} <Flag code={profile.country} id={profile.id} /></h3>
              <p style={{ color: "#81b64c", fontSize: 24 }}>
                {profile.elo} ELO
              </p>
              <p style={{ color: "#aaa", textTransform: "capitalize" }}>
                {profile.skill_level}
              </p>
            </div>
          )}

          <p style={{ color: "#aaa" }}>
            {game.isCheckmate()
              ? "Checkmate!"
              : game.isDraw()
              ? "Draw!"
              : game.isCheck()
              ? "Check!"
              : `${game.turn() === "w" ? "White" : "Black"} to move`}
          </p>

          <OpeningName moves={game.history()} />

          <button onClick={resetGame} style={buttonStyle}>
            New game
          </button>

          <button onClick={() => setView("menu")} style={{ ...buttonStyle, marginTop: 10 }}>
            Back to menu
          </button>
        </section>
      </main>
    </div>
    </GameShell>
  );
}

export default App;
