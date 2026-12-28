// Settings chosen on the Settings page, saved on this device
const KEY = "1chess-prefs";

export const DEFAULTS = {
  theme: "wood", pieces: "ivory", coords: true, legal: true,
  autoQueen: false, confirmResign: true, confirmMove: false, premoves: true, lowTime: true, nextPuzzle: false,
  evalBar: true, bestArrow: true, moveIcons: true,
  ratings: true, badges: true, flagMotion: true, focus: false,
  draws: true, rematches: true,
  volume: 100, calm: false, bigCoords: false, boldHints: false
};

// [light square, dark square]. Wood also uses its two pictures.
export const THEMES = {
  wood: { name: "Classic wood", colours: ["#d8b47e", "#8e623e"], picture: true },
  meadow: { name: "Meadow", colours: ["#e9edcc", "#6f9a55"] },
  fjord: { name: "Fjord", colours: ["#dce7ee", "#4f7fa3"] },
  slate: { name: "Slate", colours: ["#cfd3d6", "#6d747c"] },
  plum: { name: "Plum", colours: ["#e8dcef", "#85619c"] }
};
export const PIECES = {
  ivory: { name: "Ivory", white: "sepia(0.25)", black: "brightness(1.15) sepia(0.2)" },
  crisp: { name: "Crisp", white: "none", black: "none" },
  gilded: { name: "Gilded", white: "sepia(0.7) saturate(1.8)", black: "brightness(1.2) sepia(0.5)" }
};

let saved;
function read() {
  if (!saved) {
    try { saved = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { saved = { ...DEFAULTS }; }
  }
  return saved;
}
export const getPref = name => read()[name];
export function setPref(name, value) {
  saved = { ...read(), [name]: value };
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* storage blocked */ }
  apply();
}

// Stops decorative animations everywhere when "Reduce motion" is on
function apply() {
  globalThis.document?.documentElement.classList.toggle("calm", !!read().calm);
}
apply();
