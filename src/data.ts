export const REGION_CODES = {
  Afrika: 'DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW'.split(' '),
  Asien: 'AF AM AZ BH BD BT BN KH CN CY GE IN ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TJ TH TL TR TM AE UZ VN YE'.split(' '),
  Europa: 'AL AD AT BY BE BA BG HR CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT MD MC ME MK NL NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA'.split(' '),
  Nordamerika: 'AG BS BB BZ CA CR CU DM DO SV GD GT HT HN JM MX NI PA KN LC VC TT US'.split(' '),
  Südamerika: 'AR BO BR CL CO EC GY PY PE SR UY VE'.split(' '),
  Ozeanien: 'AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU'.split(' '),
} as const

export type RegionName = keyof typeof REGION_CODES

export interface Country {
  code: string
  name: string
  region: RegionName
  aliases: string[]
  emoji: string
}

export interface Mode {
  key: string
  name: string
  region: RegionName | null
  icon: string
  description: string
  color: string
  bg: string
}

const COUNTRY_OVERRIDES: Record<string, { name: string; aliases: string[] }> = {
  CD: { name: 'Demokratische Republik Kongo', aliases: ['Kongo-Kinshasa', 'DR Kongo', 'Demokratische Republik Congo'] },
  CG: { name: 'Republik Kongo', aliases: ['Kongo-Brazzaville', 'Kongo'] },
  CI: { name: 'Elfenbeinküste', aliases: ['Côte d’Ivoire', 'Cote d Ivoire', 'Ivory Coast'] },
  CZ: { name: 'Tschechien', aliases: ['Tschechische Republik'] },
  GB: { name: 'Vereinigtes Königreich', aliases: ['Großbritannien', 'Grossbritannien', 'England', 'United Kingdom', 'UK'] },
  KR: { name: 'Südkorea', aliases: ['Republik Korea', 'South Korea', 'Korea'] },
  KP: { name: 'Nordkorea', aliases: ['Demokratische Volksrepublik Korea', 'North Korea'] },
  MD: { name: 'Moldau', aliases: ['Republik Moldau', 'Moldawien'] },
  MK: { name: 'Nordmazedonien', aliases: ['Mazedonien', 'North Macedonia'] },
  PS: { name: 'Palästina', aliases: ['Palästinensische Gebiete', 'Palestine'] },
  RU: { name: 'Russland', aliases: ['Russische Föderation'] },
  SZ: { name: 'Eswatini', aliases: ['Swasiland'] },
  TL: { name: 'Osttimor', aliases: ['Timor-Leste', 'East Timor'] },
  TR: { name: 'Türkei', aliases: ['Türkiye', 'Turkiye'] },
  US: { name: 'Vereinigte Staaten', aliases: ['USA', 'Vereinigte Staaten von Amerika', 'United States'] },
  VA: { name: 'Vatikanstadt', aliases: ['Vatikan', 'Heiliger Stuhl'] },
  VN: { name: 'Vietnam', aliases: ['Viet Nam'] },
}

export const COUNTRIES: Country[] = Object.entries(REGION_CODES).flatMap(([region, codes]) => {
  const displayNames = new Intl.DisplayNames(['de'], { type: 'region' })
  return codes.map(code => {
    const override = COUNTRY_OVERRIDES[code]
    return {
      code,
      name: override?.name ?? displayNames.of(code) ?? code,
      region: region as RegionName,
      aliases: override?.aliases ?? [],
      emoji: String.fromCodePoint(...[...code].map(char => char.charCodeAt(0) + 127397)),
    }
  })
})

export const MODES: Mode[] = [
  { key: 'all', name: 'Alle Flaggen', region: null, icon: '🌍', description: 'Die ganze Welt. Wie viele erkennst du?', color: '#a995ff', bg: 'rgba(155,131,255,.13)' },
  { key: 'europa', name: 'Europa', region: 'Europa', icon: '🏰', description: 'Von den Alpen bis zum Nordkap.', color: '#70b9ff', bg: 'rgba(112,185,255,.12)' },
  { key: 'asien', name: 'Asien', region: 'Asien', icon: '🏯', description: 'Entdecke den größten Kontinent.', color: '#ff9eae', bg: 'rgba(255,116,130,.12)' },
  { key: 'afrika', name: 'Afrika', region: 'Afrika', icon: '🦁', description: 'Farben und Vielfalt eines Kontinents.', color: '#ffbb72', bg: 'rgba(255,178,103,.12)' },
  { key: 'nordamerika', name: 'Nordamerika', region: 'Nordamerika', icon: '🗽', description: 'Von Kanada bis zur Karibik.', color: '#62ddb0', bg: 'rgba(99,221,176,.12)' },
  { key: 'suedamerika', name: 'Südamerika', region: 'Südamerika', icon: '🌴', description: 'Auf Entdeckungsreise im Süden.', color: '#9be275', bg: 'rgba(155,226,117,.12)' },
  { key: 'ozeanien', name: 'Ozeanien', region: 'Ozeanien', icon: '🪸', description: 'Inseln und Flaggen im Pazifik.', color: '#68d7e8', bg: 'rgba(104,215,232,.12)' },
]

export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function dailyShuffle<T>(items: readonly T[], seed: number): T[] {
  let value = seed || 1
  const random = () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
