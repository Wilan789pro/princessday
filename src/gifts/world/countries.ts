/**
 * Every ISO 3166-1 alpha-2 code (249). Names come from the phone itself
 * (Intl.DisplayNames, English); flags are regional-indicator emoji.
 */
const CODES =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
  'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
  'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' +
  'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ ' +
  'NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
  'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ ' +
  'UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW';

export const COUNTRY_CODES: readonly string[] = CODES.split(' ');
const CODE_SET = new Set(COUNTRY_CODES);

export const isCountry = (v: unknown): v is string => typeof v === 'string' && CODE_SET.has(v);

/** Other words people search with. */
const ALIASES: Record<string, string> = {
  US: 'usa america united states',
  GB: 'uk england scotland wales britain great britain',
  AE: 'uae dubai abu dhabi emirates',
  KR: 'korea south korea',
  KP: 'korea north korea',
  NL: 'holland',
  CZ: 'czech republic czechia',
  CI: 'ivory coast',
  TR: 'turkey turkiye',
  MM: 'burma',
  SZ: 'swaziland eswatini',
  CV: 'cape verde',
  VA: 'vatican holy see',
  MK: 'macedonia',
  RU: 'russia',
  IR: 'iran',
  VN: 'vietnam',
  LA: 'laos',
  BO: 'bolivia',
  TZ: 'tanzania',
  SY: 'syria',
  MU: 'mauritius',
};

let names: Intl.DisplayNames | null | undefined;
function displayNames(): Intl.DisplayNames | null {
  if (names === undefined) {
    try {
      names = new Intl.DisplayNames(['en'], { type: 'region' });
    } catch {
      names = null;
    }
  }
  return names;
}

/** "France"; the code itself if the phone can't name it. */
export function countryName(code: string): string {
  try {
    const n = displayNames()?.of(code);
    return n && n !== code ? n : code;
  } catch {
    return code;
  }
}

/** 🇫🇷 from "FR". */
export function flag(code: string): string {
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** Lower case, no accents, single spaces. */
export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export interface Country {
  code: string;
  name: string;
  flag: string;
}

let all: Country[] | null = null;
/** Every country, A–Z by name. */
export function allCountries(): Country[] {
  if (!all) all = COUNTRY_CODES.map((code) => ({ code, name: countryName(code), flag: flag(code) })).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return all;
}

/** Countries whose name (or a common alias, or the code) matches; names that start with the query first. */
export function searchCountries(query: string, list: Country[] = allCountries()): Country[] {
  const q = fold(query);
  if (!q) return list;
  const starts: Country[] = [];
  const contains: Country[] = [];
  for (const c of list) {
    const n = fold(c.name);
    const words = `${n} ${fold(ALIASES[c.code] ?? '')}`;
    if (n.startsWith(q) || c.code.toLowerCase() === q || ` ${words}`.includes(` ${q}`)) starts.push(c);
    else if (words.includes(q)) contains.push(c);
  }
  return [...starts, ...contains];
}
