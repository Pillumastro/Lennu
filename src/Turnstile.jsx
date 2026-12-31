// Cloudflare Turnstile: the bot check on sign-up and login
import { useEffect, useRef } from "react";

const SITE_KEY = "0x4AAAAAAHLluqVa-F5w0Zj5"; // public; the secret key only goes in Supabase
const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export default function Turnstile({ onToken }) {
  const box = useRef(null);
  useEffect(() => {
    let id, timer;
    if (!document.querySelector(`script[src="${SRC}"]`)) {
      const script = document.createElement("script");
      script.src = SRC;
      script.async = true;
      script.onerror = () => script.remove(); // try again next time
      document.head.appendChild(script);
    }
    (function show() {
      if (!window.turnstile) { timer = setTimeout(show, 200); return; }
      id = window.turnstile.render(box.current, {
        sitekey: SITE_KEY, theme: "dark",
        callback: onToken,
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken("")
      });
    })();
    return () => { clearTimeout(timer); if (id !== undefined) window.turnstile.remove(id); onToken(""); };
  }, []);
  return <div ref={box} style={{ minHeight: 65, margin: "10px 0", display: "flex", justifyContent: "center" }} />;
}
