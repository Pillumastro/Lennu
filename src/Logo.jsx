// The 1CHESS title. Clicking it goes to the main menu.
export default function Logo({ onHome }) {
  return (
    <button onClick={onHome} aria-label="1CHESS, go to the main menu"
      style={{ display: "block", background: "none", border: "none", padding: "4px 0", color: "#81b64c", fontFamily: "Arial, sans-serif", fontSize: 30, fontWeight: "bold", cursor: "pointer" }}>
<img src="/logo.png" alt="1Chess" style={{ width: 150 }} />
    </button>
  );
}
