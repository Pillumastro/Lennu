// The 1CHESS title. Clicking it goes to the main menu.
// Always opens the main menu, wherever the logo is used
function goHome() {
  window.history.pushState({ view: "menu" }, "", window.location.pathname);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export default function Logo() {
  return (
    <button type="button" onClick={goHome} aria-label="1CHESS, go to the main menu"
      style={{ display: "block", background: "none", border: "none", padding: "4px 0", color: "#81b64c", fontFamily: "Arial, sans-serif", fontSize: 30, fontWeight: "bold", cursor: "pointer" }}>
<img src="/logo.png" alt="1Chess" style={{ width: 150 }} />
    </button>
  );
}
