// Catálogo central de ligas y competiciones soportadas por Apex Quant
export const LEAGUE_GROUPS = [
  {
    id: 'europa',
    label: 'Europa Top',
    icon: '🇪🇺',
    defaultOn: true,
    leagues: [
      { name: 'Premier League', slug: 'eng.1', deporte: 'futbol' },
      { name: 'LaLiga', slug: 'esp.1', deporte: 'futbol' },
      { name: 'Serie A', slug: 'ita.1', deporte: 'futbol' },
      { name: 'Bundesliga', slug: 'ger.1', deporte: 'futbol' },
      { name: 'Ligue 1', slug: 'fra.1', deporte: 'futbol' },
      { name: 'Primeira Liga', slug: 'por.1', deporte: 'futbol' },
      { name: 'Eredivisie', slug: 'ned.1', deporte: 'futbol' },
      { name: 'Champions League', slug: 'uefa.champions', deporte: 'futbol' },
      { name: 'Europa League', slug: 'uefa.europa', deporte: 'futbol' },
      { name: 'Conference League', slug: 'uefa.europa.conf', deporte: 'futbol' },
      { name: 'UEFA Super Cup', slug: 'uefa.super_cup', deporte: 'futbol' },
      { name: 'FA Cup', slug: 'eng.fa', deporte: 'futbol' },
      { name: 'Carabao Cup', slug: 'eng.league_cup', deporte: 'futbol' },
      { name: 'Community Shield', slug: 'eng.charity', deporte: 'futbol' },
      { name: 'Copa del Rey', slug: 'esp.copa_del_rey', deporte: 'futbol' },
      { name: 'Supercopa de España', slug: 'esp.super_cup', deporte: 'futbol' },
      { name: 'Coppa Italia', slug: 'ita.coppa_italia', deporte: 'futbol' },
      { name: 'Supercoppa Italiana', slug: 'ita.super_cup', deporte: 'futbol' },
      { name: 'DFB-Pokal', slug: 'ger.dfb_pokal', deporte: 'futbol' },
      { name: 'DFL-Supercup', slug: 'ger.super_cup', deporte: 'futbol' },
      { name: 'Coupe de France', slug: 'fra.coupe_de_france', deporte: 'futbol' },
      { name: 'Trophée des Champions', slug: 'fra.super_cup', deporte: 'futbol' },
      { name: 'Taça de Portugal', slug: 'por.taca.portugal', deporte: 'futbol' },
    ],
  },
  {
    id: 'arabe',
    label: 'Liga Árabe',
    icon: '🇸🇦',
    defaultOn: false,
    leagues: [
      { name: 'Saudi Pro League', slug: 'ksa.1', deporte: 'futbol' },
    ],
  },
  {
    id: 'america',
    label: 'América',
    icon: '🌎',
    defaultOn: false,
    leagues: [
      { name: 'Liga MX', slug: 'mex.1', deporte: 'futbol' },
      { name: 'MLS', slug: 'usa.1', deporte: 'futbol' },
      { name: 'Brasileirão', slug: 'bra.1', deporte: 'futbol' },
      { name: 'Liga Argentina', slug: 'arg.1', deporte: 'futbol' },
      { name: 'Copa Libertadores', slug: 'conmebol.libertadores', deporte: 'futbol' },
      { name: 'Copa Sudamericana', slug: 'conmebol.sudamericana', deporte: 'futbol' },
    ],
  },
  {
    id: 'nba',
    label: 'Baloncesto',
    icon: '🏀',
    defaultOn: true,
    leagues: [
      { name: 'NBA', slug: 'nba', deporte: 'nba' },
    ],
  },
]

export const ALL_LEAGUE_NAMES = LEAGUE_GROUPS.flatMap((g) => g.leagues.map((l) => l.name))

// Por defecto: Europa Top + NBA (cero ruido de ligas opcionales hasta que el usuario las active)
export const DEFAULT_ENABLED_LEAGUES = LEAGUE_GROUPS
  .filter((g) => g.defaultOn)
  .flatMap((g) => g.leagues.map((l) => l.name))

export function isLeagueEnabled(liga, enabledLeagues) {
  if (!Array.isArray(enabledLeagues) || enabledLeagues.length === 0) return false
  return enabledLeagues.includes(liga)
}
