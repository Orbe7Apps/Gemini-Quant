// Catálogo central de ligas y competiciones soportadas por Apex Quant
export const LEAGUE_GROUPS = [
  {
    id: 'europa',
    label: 'Europa Top',
    icon: '🇪🇺',
    defaultOn: true,
    leagues: [
      { name: 'Premier League', slug: 'eng.1', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/23.png' },
      { name: 'LaLiga', slug: 'esp.1', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/15.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/15.png' },
      { name: 'Serie A', slug: 'ita.1', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/12.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/12.png' },
      { name: 'Bundesliga', slug: 'ger.1', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/10.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/10.png' },
      { name: 'Ligue 1', slug: 'fra.1', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/9.png' },
      { name: 'Primeira Liga', slug: 'por.1', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/14.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/14.png' },
      { name: 'Eredivisie', slug: 'ned.1', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/11.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/11.png' },
      { name: 'Champions League', slug: 'uefa.champions', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/2.png' },
      { name: 'Europa League', slug: 'uefa.europa', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2310.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/2310.png' },
      { name: 'Conference League', slug: 'uefa.europa.conf', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/20296.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/20296.png' },
      { name: 'UEFA Super Cup', slug: 'uefa.super_cup', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1272.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/1272.png' },
      { name: 'FA Cup', slug: 'eng.fa', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/40.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/40.png' },
      { name: 'Carabao Cup', slug: 'eng.league_cup', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/41.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/41.png' },
      { name: 'Community Shield', slug: 'eng.charity', deporte: 'futbol', logo: '', logoDark: '' },
      { name: 'Copa del Rey', slug: 'esp.copa_del_rey', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/80.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/80.png' },
      { name: 'Supercopa de España', slug: 'esp.super_cup', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/431.png', logoDark: 'https://a.espncdn.com/guid/f3ea21b4-d55a-317d-9e8e-6dfd6cd7963a/logos/default-dark.png' },
      { name: 'Coppa Italia', slug: 'ita.coppa_italia', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2192.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2192.png' },
      { name: 'Supercoppa Italiana', slug: 'ita.super_cup', deporte: 'futbol', logo: 'https://a.espncdn.com/guid/9ac93c94-9f6b-4428-839d-1b8a5fdc7a6a/logos/default-dark.png', logoDark: 'https://a.espncdn.com/guid/9ac93c94-9f6b-4428-839d-1b8a5fdc7a6a/logos/default-dark.png' },
      { name: 'DFB-Pokal', slug: 'ger.dfb_pokal', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2061.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/2061.png' },
      { name: 'DFL-Supercup', slug: 'ger.super_cup', deporte: 'futbol', logo: '', logoDark: '' },
      { name: 'Coupe de France', slug: 'fra.coupe_de_france', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/182.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/182.png' },
      { name: 'Trophée des Champions', slug: 'fra.super_cup', deporte: 'futbol', logo: '', logoDark: '' },
      { name: 'Taça de Portugal', slug: 'por.taca.portugal', deporte: 'futbol', logo: '', logoDark: '' },
    ],
  },
  {
    id: 'arabe',
    label: 'Liga Árabe',
    icon: '🇸🇦',
    defaultOn: false,
    leagues: [
      { name: 'Saudi Pro League', slug: 'ksa.1', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2488.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/2488.png' },
    ],
  },
  {
    id: 'america',
    label: 'América',
    icon: '🌎',
    defaultOn: false,
    leagues: [
      { name: 'Liga MX', slug: 'mex.1', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/22.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/22.png' },
      { name: 'MLS', slug: 'usa.1', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/19.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/19.png' },
      { name: 'Brasileirão', slug: 'bra.1', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/85.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/85.png' },
      { name: 'Liga Argentina', slug: 'arg.1', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/1.png' },
      { name: 'Copa Libertadores', slug: 'conmebol.libertadores', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/58.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/58.png' },
      { name: 'Copa Sudamericana', slug: 'conmebol.sudamericana', deporte: 'futbol', logo: 'https://a.espncdn.com/i/leaguelogos/soccer/500/1208.png', logoDark: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/1208.png' },
    ],
  },
  {
    id: 'nba',
    label: 'Baloncesto',
    icon: '🏀',
    defaultOn: true,
    leagues: [
      { name: 'NBA', slug: 'nba', deporte: 'nba', logo: 'https://a.espncdn.com/i/teamlogos/leagues/500/nba.png', logoDark: 'https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500-dark/nba.png&w=500&h=500&transparent=true' },
    ],
  },
]

const LEAGUE_LOGO_MAP = Object.fromEntries(
  LEAGUE_GROUPS.flatMap((g) => g.leagues.map((l) => [l.name, { logo: l.logo || '', logoDark: l.logoDark || l.logo || '' }])),
)

export function getLeagueLogos(name) {
  return LEAGUE_LOGO_MAP[name] || { logo: '', logoDark: '' }
}

export const ALL_LEAGUE_NAMES = LEAGUE_GROUPS.flatMap((g) => g.leagues.map((l) => l.name))

// Por defecto: Europa Top + NBA (cero ruido de ligas opcionales hasta que el usuario las active)
export const DEFAULT_ENABLED_LEAGUES = LEAGUE_GROUPS
  .filter((g) => g.defaultOn)
  .flatMap((g) => g.leagues.map((l) => l.name))

export function isLeagueEnabled(liga, enabledLeagues) {
  if (!Array.isArray(enabledLeagues) || enabledLeagues.length === 0) return false
  return enabledLeagues.includes(liga)
}
