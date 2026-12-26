// Colourful menu icons drawn for 1Chess, on a 32x32 grid
const ICONS = {
  online: <>
    <circle cx="16" cy="16" r="13" fill="#4aa8e8" />
    <path d="M7 9c4-3 8-2 9 1s-2 4-4 5-1 5-4 4-5-6-1-10zM19 17c3-2 8-1 8 1s-3 8-6 8-1-4-3-5 0-3 1-4z" fill="#81b64c" />
    <path d="M8 8a11 11 0 0 1 9-4" stroke="#fff" strokeOpacity=".6" strokeWidth="2" fill="none" strokeLinecap="round" />
  </>,
  openings: <>
    <path d="M3 7c5-3 9-2 13 1v19c-4-3-8-4-13-1z" fill="#81b64c" />
    <path d="M29 7c-5-3-9-2-13 1v19c4-3 8-4 13-1z" fill="#a8d478" />
  </>,
  bots: <>
    <path d="M16 9V5" stroke="#b9c8d6" strokeWidth="2.5" />
    <circle cx="16" cy="4.5" r="2.8" fill="#ffc93c" />
    <rect x="2" y="15" width="5" height="9" rx="2" fill="#7f9bb3" /><rect x="25" y="15" width="5" height="9" rx="2" fill="#7f9bb3" />
    <rect x="5" y="9" width="22" height="20" rx="7" fill="#dfe7ee" />
    <rect x="8.5" y="13.5" width="15" height="8" rx="4" fill="#22303c" />
    <circle cx="12.5" cy="17.5" r="2" fill="#4fe0d0" /><circle cx="19.5" cy="17.5" r="2" fill="#4fe0d0" />
    <rect x="12" y="24" width="8" height="2.2" rx="1.1" fill="#7f9bb3" />
  </>,
  board: <>
    <circle cx="16" cy="9" r="6" fill="#f3dfb4" />
    <path d="M12.5 13h7c0 5 1.5 8 4 11h-15c2.500-3 4-6 4-11z" fill="#e6c88e" />
    <rect x="10.500" y="13" width="11" height="3" rx="1.5" fill="#c99a57" />
    <rect x="6" y="24" width="20" height="5" rx="2.500" fill="#c99a57" />
    <circle cx="14" cy="7" r="1.8" fill="#fff" fillOpacity=".8" />
  </>,
  history: <>
    <circle cx="16" cy="16" r="13" fill="#e8893a" />
    <circle cx="16" cy="16" r="9.500" fill="#fff6e8" />
    <path d="M16 10v6.5l4.5 3" stroke="#5b3a1e" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </>,
  stats: <>
    <rect x="3" y="17" width="7" height="12" rx="2" fill="#4aa8e8" />
    <rect x="12.500" y="10" width="7" height="19" rx="2" fill="#81b64c" />
    <rect x="22" y="3" width="7" height="26" rx="2" fill="#ffc93c" />
  </>,
  profile: <>
    <circle cx="16" cy="16" r="14" fill="#9b72cf" />
    <circle cx="16" cy="12.500" r="5.500" fill="#fff" />
    <path d="M6.500 26c1-10 18-10 19 0a14 14 0 0 1-19 0z" fill="#fff" />
  </>,
  settings: <>
    <circle cx="16" cy="16" r="11" fill="none" stroke="#9fb0bf" strokeWidth="6" strokeDasharray="4.8 3.84" />
    <circle cx="16" cy="16" r="7" fill="none" stroke="#c8d3dd" strokeWidth="6" />
  </>,
  logout: <>
    <rect x="4" y="3" width="17" height="26" rx="3" fill="#a9744a" />
    <circle cx="16" cy="17" r="1.8" fill="#ffc93c" />
    <path d="M18 16h11m-4.500-5l5 5-5 5" stroke="#ff6b5e" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </>
};

export default function NavIcon({ name }) {
  return <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true" style={{ flexShrink: 0 }}>{ICONS[name]}</svg>;
}
