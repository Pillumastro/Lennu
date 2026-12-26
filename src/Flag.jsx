const CODES = "AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW".split(" ");
const names = new Intl.DisplayNames(["en"], { type: "region" });
const COUNTRIES = CODES.map(c => [c, names.of(c)]).sort((a, b) => a[1].localeCompare(b[1]));

// Flag pictures, because Windows cannot draw flag emojis
export default function Flag({ code }) {
  if (!CODES.includes(code)) return null;
  return <img src={`https://flagcdn.com/${code.toLowerCase()}.svg`} alt={names.of(code)} title={names.of(code)}
    style={{ width: 22, height: 15, objectFit: "cover", borderRadius: 2, verticalAlign: "middle", margin: "0 4px" }} />;
}

export function CountrySelect({ value, onChange, style }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)} style={style}>
      <option value="">No country</option>
      {COUNTRIES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
    </select>
  );
}
