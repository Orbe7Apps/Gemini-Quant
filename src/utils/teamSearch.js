/**
 * Normaliza texto para búsqueda insensible a mayúsculas, acentos y puntuación.
 */
export function normalizeSearchText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

// Aliases de los 30 equipos NBA (ciudad, estado, abreviaturas y apodos ES/EN)
const NBA_TEAM_ALIASES = [
  { keys: ['hawks', 'atl'], aliases: 'atlanta atlanta hawks georgia atl' },
  { keys: ['celtics', 'bos'], aliases: 'boston boston celtics massachusetts bos' },
  { keys: ['nets', 'bkn', 'brk'], aliases: 'brooklyn new york nueva york ny bkn brooklyn nets' },
  { keys: ['hornets', 'cha', 'cho'], aliases: 'charlotte charlotte hornets north carolina cha' },
  { keys: ['bulls', 'chi'], aliases: 'chicago chicago bulls illinois chi' },
  { keys: ['cavaliers', 'cavs', 'cle'], aliases: 'cleveland cavs cleveland cavaliers ohio cle' },
  { keys: ['mavericks', 'mavs', 'dal'], aliases: 'dallas mavs dallas mavericks texas dal' },
  { keys: ['nuggets', 'den'], aliases: 'denver denver nuggets colorado den' },
  { keys: ['pistons', 'det'], aliases: 'detroit detroit pistons michigan det' },
  { keys: ['warriors', 'gs', 'gsw'], aliases: 'golden state san francisco oakland bay area gsw gs golden state warriors' },
  { keys: ['rockets', 'hou'], aliases: 'houston houston rockets texas hou' },
  { keys: ['pacers', 'ind'], aliases: 'indiana indianapolis indiana pacers ind' },
  { keys: ['clippers', 'lac'], aliases: 'los angeles la lac clips los angeles clippers california' },
  { keys: ['lakers', 'lal'], aliases: 'los angeles la lal los angeles lakers california' },
  { keys: ['grizzlies', 'mem'], aliases: 'memphis memphis grizzlies tennessee mem' },
  { keys: ['heat', 'mia'], aliases: 'miami miami heat florida mia' },
  { keys: ['bucks', 'mil'], aliases: 'milwaukee milwaukee bucks wisconsin mil' },
  { keys: ['timberwolves', 'wolves', 'min'], aliases: 'minnesota minneapolis wolves minnesota timberwolves min' },
  { keys: ['pelicans', 'no', 'nop'], aliases: 'new orleans nueva orleans louisiana nop no new orleans pelicans' },
  { keys: ['knicks', 'ny', 'nyk'], aliases: 'new york nueva york nyk ny new york knicks' },
  { keys: ['thunder', 'okc'], aliases: 'oklahoma oklahoma city okc oklahoma city thunder' },
  { keys: ['magic', 'orl'], aliases: 'orlando orlando magic florida orl' },
  { keys: ['76ers', 'sixers', 'phi'], aliases: 'philadelphia filadelfia sixers philly phi philadelphia 76ers' },
  { keys: ['suns', 'phx', 'pho'], aliases: 'phoenix fenix arizona phx phoenix suns' },
  { keys: ['trail blazers', 'blazers', 'por'], aliases: 'portland blazers oregon por portland trail blazers' },
  { keys: ['kings', 'sac'], aliases: 'sacramento sac california sacramento kings' },
  { keys: ['spurs', 'sa', 'sas'], aliases: 'san antonio texas sas sa san antonio spurs' },
  { keys: ['raptors', 'tor'], aliases: 'toronto canada ontario tor toronto raptors' },
  { keys: ['jazz', 'uta', 'utah'], aliases: 'utah salt lake city uta utah jazz' },
  { keys: ['wizards', 'wsh', 'was'], aliases: 'washington dc wsh was washington wizards' },
]

// Aliases de MLB (30 equipos) y LVBP (8 equipos)
const BASEBALL_TEAM_ALIASES = [
  // MLB
  { keys: ['diamondbacks', 'd backs', 'dbacks', 'ari'], aliases: 'arizona phoenix dbacks cascabeles arizona diamondbacks' },
  { keys: ['braves', 'atl'], aliases: 'atlanta bravos georgia atlanta braves' },
  { keys: ['orioles', 'bal'], aliases: 'baltimore maryland baltimore orioles' },
  { keys: ['red sox', 'bos'], aliases: 'boston medias rojas massachusetts boston red sox' },
  { keys: ['cubs', 'chc'], aliases: 'chicago cachorros illinois chicago cubs' },
  { keys: ['white sox', 'cws', 'chw'], aliases: 'chicago medias blancas illinois chicago white sox' },
  { keys: ['reds', 'cin'], aliases: 'cincinnati rojos ohio cincinnati reds' },
  { keys: ['guardians', 'cle'], aliases: 'cleveland guardianes ohio cleveland guardians' },
  { keys: ['rockies', 'col'], aliases: 'colorado denver colorado rockies' },
  { keys: ['tigers', 'det'], aliases: 'detroit tigres michigan detroit tigers' },
  { keys: ['astros', 'hou'], aliases: 'houston texas houston astros' },
  { keys: ['royals', 'kc', 'kcr'], aliases: 'kansas city reales missouri kansas city royals' },
  { keys: ['angels', 'laa'], aliases: 'los angeles anaheim angelinos la los angeles angels' },
  { keys: ['dodgers', 'lad'], aliases: 'los angeles la california los angeles dodgers' },
  { keys: ['marlins', 'mia'], aliases: 'miami florida miami marlins' },
  { keys: ['brewers', 'mil'], aliases: 'milwaukee cerveceros wisconsin milwaukee brewers' },
  { keys: ['twins', 'min'], aliases: 'minnesota minneapolis mellizos minnesota twins' },
  { keys: ['mets', 'nym'], aliases: 'new york nueva york ny queens new york mets' },
  { keys: ['yankees', 'nyy'], aliases: 'new york nueva york ny bronx yanquis new york yankees' },
  { keys: ['athletics', 'ath', 'oak'], aliases: 'oakland sacramento atleticos athletics' },
  { keys: ['phillies', 'phi'], aliases: 'philadelphia filadelfia filis philadelphia phillies' },
  { keys: ['pirates', 'pit'], aliases: 'pittsburgh piratas pennsylvania pittsburgh pirates' },
  { keys: ['padres', 'sd', 'sdp'], aliases: 'san diego california san diego padres' },
  { keys: ['giants', 'sf', 'sfg'], aliases: 'san francisco gigantes california san francisco giants' },
  { keys: ['mariners', 'sea'], aliases: 'seattle marineros washington seattle mariners' },
  { keys: ['cardinals', 'stl'], aliases: 'st louis saint louis san luis cardenales st louis cardinals' },
  { keys: ['rays', 'tb', 'tbr'], aliases: 'tampa tampa bay florida tampa bay rays' },
  { keys: ['rangers', 'tex'], aliases: 'texas arlington dallas vigilantes texas rangers' },
  { keys: ['blue jays', 'tor'], aliases: 'toronto azulejos canada toronto blue jays' },
  { keys: ['nationals', 'wsh', 'was'], aliases: 'washington dc nacionales washington nationals' },
  // LVBP
  { keys: ['leones', 'caracas', 'leo'], aliases: 'caracas leones del caracas caraquistas lvbp venezuela' },
  { keys: ['navegantes', 'magallanes', 'mag'], aliases: 'magallanes valencia carabobo navegantes del magallanes turcos lvbp venezuela' },
  { keys: ['cardenales', 'lara', 'lar'], aliases: 'lara barquisimeto cardenales de lara pajaros rojos lvbp venezuela' },
  { keys: ['aguilas', 'zulia', 'zul'], aliases: 'zulia maracaibo aguilas del zulia rapaces lvbp venezuela' },
  { keys: ['tiburones', 'la guaira', 'lag'], aliases: 'la guaira vargas tiburones de la guaira escualos lvbp venezuela' },
  { keys: ['tigres de aragua', 'aragua', 'ara'], aliases: 'aragua maracay tigres de aragua bengalies lvbp venezuela' },
  { keys: ['caribes', 'anzoategui', 'anz'], aliases: 'anzoategui puerto la cruz caribes de anzoategui tribu lvbp venezuela' },
  { keys: ['bravos de margarita', 'margarita', 'mar'], aliases: 'margarita nueva esparta bravos de margarita insulares lvbp venezuela' },
]

// Aliases comunes de clubes de fútbol (ciudades, apodos y abreviaturas)
const FUTBOL_TEAM_ALIASES = [
  { keys: ['real madrid', 'rma'], aliases: 'madrid merengues blancos espana' },
  { keys: ['barcelona', 'bar'], aliases: 'barca cataluna cules fcb espana' },
  { keys: ['atletico madrid', 'atletico de madrid', 'atm'], aliases: 'atleti colchoneros madrid espana' },
  { keys: ['sevilla'], aliases: 'andalucia espana' },
  { keys: ['real betis', 'betis'], aliases: 'sevilla verdiblancos espana' },
  { keys: ['athletic club', 'athletic bilbao'], aliases: 'bilbao leones espana' },
  { keys: ['real sociedad'], aliases: 'san sebastian donostia espana' },
  { keys: ['manchester city', 'man city', 'mci'], aliases: 'manchester city citizens inglaterra' },
  { keys: ['manchester united', 'man united', 'man utd', 'mun'], aliases: 'manchester united red devils inglaterra' },
  { keys: ['arsenal', 'ars'], aliases: 'londres london gunners inglaterra' },
  { keys: ['chelsea', 'che'], aliases: 'londres london blues inglaterra' },
  { keys: ['tottenham', 'tot'], aliases: 'spurs londres london inglaterra' },
  { keys: ['west ham', 'whu'], aliases: 'londres london hammers inglaterra' },
  { keys: ['crystal palace', 'cry'], aliases: 'londres london eagles inglaterra' },
  { keys: ['fulham', 'ful'], aliases: 'londres london inglaterra' },
  { keys: ['brentford', 'bre'], aliases: 'londres london bees inglaterra' },
  { keys: ['liverpool', 'liv'], aliases: 'reds merseyside inglaterra' },
  { keys: ['everton', 'eve'], aliases: 'liverpool toffees inglaterra' },
  { keys: ['aston villa', 'avl'], aliases: 'birmingham villanos inglaterra' },
  { keys: ['newcastle', 'new'], aliases: 'magpies urracas inglaterra' },
  { keys: ['paris saint germain', 'psg'], aliases: 'psg paris francia' },
  { keys: ['marseille', 'marsella', 'om'], aliases: 'marsella marseille francia' },
  { keys: ['lyon', 'ol'], aliases: 'olympique lyonnais francia' },
  { keys: ['monaco', 'asm'], aliases: 'principado francia' },
  { keys: ['bayern munich', 'bayern', 'fcb'], aliases: 'munich munchen baviera alemania' },
  { keys: ['borussia dortmund', 'dortmund', 'bvb'], aliases: 'bvb dortmund alemania' },
  { keys: ['bayer leverkusen', 'leverkusen'], aliases: 'leverkusen alemania' },
  { keys: ['rb leipzig', 'leipzig'], aliases: 'leipzig alemania' },
  { keys: ['inter', 'internazionale', 'inter milan'], aliases: 'milan milano nerazzurri italia' },
  { keys: ['ac milan', 'milan'], aliases: 'milan milano rossoneri italia' },
  { keys: ['juventus', 'juv'], aliases: 'juve turin torino italia' },
  { keys: ['napoli', 'napoles'], aliases: 'napoles napoli italia' },
  { keys: ['roma', 'as roma'], aliases: 'roma giallorossi italia' },
  { keys: ['lazio'], aliases: 'roma biancocelesti italia' },
  { keys: ['atalanta'], aliases: 'bergamo italia' },
  { keys: ['fiorentina'], aliases: 'florencia firenze italia' },
  { keys: ['benfica'], aliases: 'lisboa portugal aguilas' },
  { keys: ['sporting', 'sporting cp'], aliases: 'lisboa portugal leones' },
  { keys: ['porto', 'fc porto'], aliases: 'oporto portugal dragones' },
  { keys: ['ajax'], aliases: 'amsterdam holanda paises bajos' },
  { keys: ['psv'], aliases: 'eindhoven holanda paises bajos' },
  { keys: ['feyenoord'], aliases: 'rotterdam holanda paises bajos' },
  { keys: ['inter miami'], aliases: 'miami mls florida' },
  { keys: ['flamengo'], aliases: 'rio de janeiro brasil mengao' },
  { keys: ['palmeiras'], aliases: 'sao paulo brasil verdao' },
  { keys: ['corinthians'], aliases: 'sao paulo brasil timao' },
  { keys: ['boca juniors', 'boca'], aliases: 'buenos aires argentina xeneize' },
  { keys: ['river plate', 'river'], aliases: 'buenos aires argentina millonario' },
  { keys: ['club america', 'america'], aliases: 'cdmx ciudad de mexico aguilas liga mx' },
  { keys: ['guadalajara', 'chivas'], aliases: 'chivas guadalajara rebano liga mx' },
  { keys: ['monterrey', 'rayados'], aliases: 'rayados monterrey liga mx' },
  { keys: ['cruz azul'], aliases: 'maquina cdmx ciudad de mexico liga mx' },
  { keys: ['al nassr'], aliases: 'riad arabia saudi' },
  { keys: ['al hilal'], aliases: 'riad arabia saudi' },
  { keys: ['al ittihad'], aliases: 'yeda arabia saudi' },
]

const SPORT_KEYWORDS = {
  nba: 'nba basket basquet baloncesto basketball',
  futbol: 'futbol soccer football',
  lvbp: 'baseball beisbol lvbp mlb',
}

function getTeamAliases(team, deporte) {
  if (!team) return ''
  const nombre = normalizeSearchText(team.nombre)
  const corto = normalizeSearchText(team.corto)
  const completo = normalizeSearchText(team.nombreCompleto)
  const table =
    deporte === 'nba'
      ? NBA_TEAM_ALIASES
      : deporte === 'lvbp' || deporte === 'baseball'
        ? BASEBALL_TEAM_ALIASES
        : FUTBOL_TEAM_ALIASES

  const extras = []
  for (const entry of table) {
    const matched = entry.keys.some((k) => {
      if (k === nombre || k === corto || k === completo) return true
      // Para fútbol o nombres compuestos (ej. "Atlanta Hawks" o "Real Madrid CF")
      return k.length >= 4 && (nombre.includes(k) || completo.includes(k))
    })
    if (matched) extras.push(entry.aliases)
  }
  return extras.join(' ')
}

/**
 * Construye el texto indexable de un partido (equipos, ciudades, abreviaturas, liga y deporte).
 */
export function buildMatchSearchIndex(match) {
  const parts = [
    match?.local?.nombre,
    match?.local?.nombreCompleto,
    match?.local?.ciudad,
    match?.local?.corto,
    getTeamAliases(match?.local, match?.deporte),
    match?.visitante?.nombre,
    match?.visitante?.nombreCompleto,
    match?.visitante?.ciudad,
    match?.visitante?.corto,
    getTeamAliases(match?.visitante, match?.deporte),
    match?.liga,
    SPORT_KEYWORDS[match?.deporte] || match?.deporte,
  ]
  return normalizeSearchText(parts.filter(Boolean).join(' '))
}

/**
 * Verifica si todos los términos escritos en la búsqueda coinciden con el partido.
 */
export function matchesSearchQuery(match, rawQuery) {
  const normalized = normalizeSearchText(rawQuery)
  if (!normalized) return true
  const tokens = normalized.split(' ').filter(Boolean)
  if (tokens.length === 0) return true
  const haystack = buildMatchSearchIndex(match)
  return tokens.every((token) => haystack.includes(token))
}
