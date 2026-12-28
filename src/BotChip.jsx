// Stockfish drawn as a processor. The piece inside grows with the level.
const B = "L1149 494V547H851V494L899 465";
const PIECES = {
  pawn: <path d={`M1101 465${B}L930 345H890V305L938 288C885 235 918 170 1000 170S1115 235 1062 288L1110 305V345H1070L1101 465Z`} />,
  knight: <><path d={`M1101 465${B}C899 400 920 375 948 338L885 375L848 325L938 232V170L992 205C1085 208 1140 285 1138 370C1138 420 1112 440 1101 465Z`} /><circle cx="988" cy="278" r="22" fill="#fff" stroke="none" /></>,
  bishop: <path d={`M1101 465${B}L925 405C868 358 878 278 973 208C948 192 958 160 1000 160S1052 192 1027 208C1122 278 1132 358 1075 405L1101 465Z`} />,
  rook: <path d="M866 178H928V230H971V178H1029V230H1072V178H1134V293L1101 322V465L1149 494V547H851V494L899 465V322L866 293Z" />,
  queen: <>
    <path d="M912 385L858 278L945 325L922 228L978 312L1000 205L1022 312L1078 228L1055 325L1142 278L1088 385Z" />
    <path d="M905 385H1095V435H905Z" />
    <path d="M925 435L910 485L851 508V547H1149V508L1090 485L1075 435" />
    {[[850, 252], [918, 200], [1000, 178], [1082, 200], [1150, 252]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="23" fill="#131416" strokeWidth="18" />)}
  </>
};
// Each icon, the highest ELO that still uses it, and the level picked when you click it
export const CHIPS = [["pawn", 400, 100], ["knight", 1000, 500], ["bishop", 1700, 1500], ["rook", 2500, 2000], ["queen", 3200, 3200]];
export const pieceFor = elo => (CHIPS.find(([, max]) => elo <= max) ?? CHIPS.at(-1))[0];

export default function BotChip({ elo, size = 52 }) {
  const piece = pieceFor(elo);
  return (
    <svg width={size} height={size} viewBox="0 0 130 130" role="img" aria-label={`Stockfish processor, ${piece}`} style={{ flexShrink: 0 }}>
      {/* The same five pins on each of the four sides */}
      {[0, 90, 180, 270].map(turn => (
        <g key={turn} transform={`rotate(${turn} 65 65)`}>
          {[36, 49, 62, 75, 88].map(x => <g key={x}><rect x={x} y="3" width="6" height="9" fill="#f4f4f2" /><rect x={x} y="12" width="6" height="5" fill="#8f8d89" /></g>)}
          <rect x="11" y="11" width="6" height="6" rx="1.5" fill="#eceae6" />
        </g>
      ))}
      <rect x="21" y="21" width="88" height="88" rx="12" fill="#484846" />
      <rect x="26" y="26" width="78" height="78" rx="8" fill="#131416" stroke="#2e2e2c" strokeWidth="1.5" />
      <svg x="31" y="29" width="68" height="72" viewBox="815 140 370 425" fill="none" stroke="#fff" strokeWidth="22" strokeLinejoin="round">{PIECES[piece]}</svg>
    </svg>
  );
}
