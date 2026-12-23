const LEAGUE_SLUGS = {
  'Premier League': { sport: 'soccer', slug: 'eng.1' },
  LaLiga: { sport: 'soccer', slug: 'esp.1' },
  'Serie A': { sport: 'soccer', slug: 'ita.1' },
  Bundesliga: { sport: 'soccer', slug: 'ger.1' },
  'Ligue 1': { sport: 'soccer', slug: 'fra.1' },
  'Primeira Liga': { sport: 'soccer', slug: 'por.1' },
  Eredivisie: { sport: 'soccer', slug: 'ned.1' },
  'Saudi Pro League': { sport: 'soccer', slug: 'ksa.1' },
  'Liga MX': { sport: 'soccer', slug: 'mex.1' },
  MLS: { sport: 'soccer', slug: 'usa.1' },
  Brasileirão: { sport: 'soccer', slug: 'bra.1' },
  'Liga Argentina': { sport: 'soccer', slug: 'arg.1' },
  'Copa Libertadores': { sport: 'soccer', slug: 'conmebol.libertadores' },
  'Copa Sudamericana': { sport: 'soccer', slug: 'conmebol.sudamericana' },
  'Champions League': { sport: 'soccer', slug: 'uefa.champions' },
  'Europa League': { sport: 'soccer', slug: 'uefa.europa' },
  'Conference League': { sport: 'soccer', slug: 'uefa.europa.conf' },
  'UEFA Super Cup': { sport: 'soccer', slug: 'uefa.super_cup' },
  'FA Cup': { sport: 'soccer', slug: 'eng.fa' },
  'Carabao Cup': { sport: 'soccer', slug: 'eng.league_cup' },
  'Community Shield': { sport: 'soccer', slug: 'eng.charity' },
  'Copa del Rey': { sport: 'soccer', slug: 'esp.copa_del_rey' },
  'Supercopa de España': { sport: 'soccer', slug: 'esp.super_cup' },
  'Coppa Italia': { sport: 'soccer', slug: 'ita.coppa_italia' },
  'Supercoppa Italiana': { sport: 'soccer', slug: 'ita.super_cup' },
  'DFB-Pokal': { sport: 'soccer', slug: 'ger.dfb_pokal' },
  'DFL-Supercup': { sport: 'soccer', slug: 'ger.super_cup' },
  'Coupe de France': { sport: 'soccer', slug: 'fra.coupe_de_france' },
  'Trophée des Champions': { sport: 'soccer', slug: 'fra.super_cup' },
  'Taça de Portugal': { sport: 'soccer', slug: 'por.taca.portugal' },
  NBA: { sport: 'basketball', slug: 'nba' },
}

const STAT_LABELS = {
  goalDifference: 'Dif. de goles',
  totalGoals: 'Goles a favor',
  goalsConceded: 'Goles en contra',
  goalAssists: 'Asistencias',
  shotsOnTarget: 'Tiros al arco',
  totalShots: 'Tiros totales',
  possessionPct: 'Posesión %',
  wonCorners: 'Córners',
  foulsCommitted: 'Faltas',
  yellowCards: 'T. amarillas',
  redCards: 'T. rojas',
  saves: 'Atajadas',
  streak: 'Racha actual',
  'Last Ten Games': 'Últimos 10',
  avgPoints: 'Pts a favor / juego',
  avgPointsAgainst: 'Pts en contra / juego',
  fieldGoalPct: 'TC %',
  threePointFieldGoalPct: 'Triples %',
  freeThrowPct: 'TL %',
  totalRebounds: 'Rebotes',
  rebounds: 'Rebotes',
  assists: 'Asistencias',
  turnovers: 'Pérdidas',
  steals: 'Robos',
  blocks: 'Tapones',
}

const LEADER_LABELS = {
  Matches: 'Partidos',
  Goals: 'Goles',
  Assists: 'Asistencias',
  'Total Shots': 'Tiros totales',
  'Shots on Target': 'Tiros al arco',
  'Accurate Passes': 'Pases precisos',
  Saves: 'Atajadas',
  Points: 'Puntos',
  Rebounds: 'Rebotes',
  Steals: 'Robos',
  Blocks: 'Tapones',
}

function formatLeaderDisplay(rawValue, category, sport) {
  const str = String(rawValue || '').trim()
  if (!str) return { main: '—', sub: '' }
  // Formato típico de fútbol ESPN: "Matches: 15, Goals: 9"
  const mMatches = str.match(/Matches:\s*(\d+)/i)
  const mGoals = str.match(/Goals:\s*(\d+)/i)
  const mAssists = str.match(/Assists:\s*(\d+)/i)
  if (mGoals) {
    return { main: mGoals[1], sub: mMatches ? `Goles · ${mMatches[1]} PJ` : 'Goles' }
  }
  if (mAssists) {
    return { main: mAssists[1], sub: mMatches ? `Asist. · ${mMatches[1]} PJ` : 'Asistencias' }
  }
  if (sport === 'basketball') {
    const abbr =
      category === 'Puntos' ? 'PTS'
        : category === 'Rebotes' ? 'REB'
          : category === 'Asistencias' ? 'AST'
            : category === 'Robos' ? 'ROB'
              : category === 'Tapones' ? 'TAP'
                : category
    return { main: str, sub: abbr }
  }
  return { main: str, sub: category }
}

function pickJerseyImage(jerseyImages) {
  if (!Array.isArray(jerseyImages) || jerseyImages.length === 0) return { dark: null, light: null }
  const darkObj = jerseyImages.find((im) => im?.rel?.includes('dark') || String(im?.href || '').includes('darkMode=true'))
  const lightObj = jerseyImages.find((im) => im?.rel?.includes('default') || String(im?.href || '').includes('darkMode=false'))
  return {
    dark: darkObj?.href || lightObj?.href || jerseyImages[0]?.href || null,
    light: lightObj?.href || darkObj?.href || jerseyImages[0]?.href || null,
  }
}

const INJURY_STATUS = {
  Out: 'Baja',
  'Day-To-Day': 'Día a día',
  Questionable: 'Cuestionable',
  Doubtful: 'En duda',
  Probable: 'Probable',
  Injured: 'Lesionado',
}

const cache = new Map()
const mapResultLetter = (ch) => {
  const u = String(ch || '').toUpperCase()
  return u === 'W' ? 'G' : u === 'L' ? 'P' : u === 'D' ? 'E' : u
}

export async function fetchMatchDetails(partidoId, liga, localCorto, visitanteCorto, opts = {}) {
  if (!partidoId || !liga) return null
  const mapping = LEAGUE_SLUGS[liga]
  const eventId = String(partidoId).split('-').pop()
  if (!mapping || !/^\d+$/.test(eventId)) return null
  const cacheKey = `${mapping.slug}-${eventId}`
  const cached = cache.get(cacheKey)
  if (!opts.force && cached) {
    const ttl = cached.data?.live?.state === 'in' ? 25000 : cached.data?.live?.state === 'post' ? 600000 : 90000
    if (Date.now() - cached.ts < ttl) return cached.data
  }

  const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${mapping.sport}/${mapping.slug}/summary?event=${eventId}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const j = await res.json()

  const headerComp = j.header?.competitions?.[0] || {}
  const headerComps = headerComp.competitors || []
  const homeHeader = headerComps.find((c) => c.homeAway === 'home') || headerComps[0]
  const awayHeader = headerComps.find((c) => c.homeAway === 'away') || headerComps[1]
  const statusType = headerComp.status?.type || {}
  const state = statusType.state || 'pre'
  const detail = statusType.shortDetail || statusType.detail || ''
  const scoreHome = homeHeader?.score !== undefined && homeHeader?.score !== '' ? String(homeHeader.score) : null
  const scoreAway = awayHeader?.score !== undefined && awayHeader?.score !== '' ? String(awayHeader.score) : null
  const homeLines = Array.isArray(homeHeader?.linescores) ? homeHeader.linescores : []
  const awayLines = Array.isArray(awayHeader?.linescores) ? awayHeader.linescores : []
  const maxPeriods = Math.max(homeLines.length, awayLines.length)
  const periods = []
  for (let i = 0; i < maxPeriods; i++) {
    const label = mapping.sport === 'basketball' ? (i < 4 ? `Q${i + 1}` : `TE${i - 3}`) : `${i + 1}T`
    periods.push({
      label,
      home: homeLines[i]?.displayValue ?? String(homeLines[i]?.value ?? '—'),
      away: awayLines[i]?.displayValue ?? String(awayLines[i]?.value ?? '—'),
    })
  }
  const live = { state, detail, scoreHome, scoreAway, periods }
  const homeTeamId = homeHeader?.id ? String(homeHeader.id) : null
  const awayTeamId = awayHeader?.id ? String(awayHeader.id) : null

  const rawKeyEvents = Array.isArray(j.keyEvents) && j.keyEvents.length > 0
    ? j.keyEvents
    : Array.isArray(headerComp.details)
      ? headerComp.details
      : []

  const keyEvents = rawKeyEvents
    .map((ev) => {
      const typeText = String(ev.type?.text || '')
      const lower = typeText.toLowerCase()
      const isScoring = Boolean(ev.scoringPlay) || lower.includes('goal') || lower.includes('penalty') && !lower.includes('missed')
      const isRed = lower.includes('red card')
      const isOwnGoal = lower.includes('own goal')
      const isPenalty = lower.includes('penalty') && !lower.includes('missed')
      if (!isScoring && !isRed) return null

      const teamId = ev.team?.id ? String(ev.team.id) : null
      const side = teamId && homeTeamId && teamId === homeTeamId
        ? 'home'
        : teamId && awayTeamId && teamId === awayTeamId
          ? 'away'
          : 'neutral'

      const athleteFromParticipants = ev.participants?.[0]?.athlete?.displayName
      const athleteFromInvolved = ev.athletesInvolved?.[0]?.displayName
      const rawShort = String(ev.shortText || ev.text || '')
      const cleanedText = rawShort
        .replace(/\s*\(?\s*(Goal|Own Goal|Penalty|Red Card)\s*\)?\s*/gi, '')
        .replace(/^\s*-\s*|\s*-\s*$/g, '')
        .trim()
      const player = athleteFromParticipants || athleteFromInvolved || cleanedText || typeText
      const kind = isRed ? 'red' : isOwnGoal ? 'og' : isPenalty ? 'pen' : 'goal'
      const label = isRed ? 'Roja' : isOwnGoal ? 'Autogol' : isPenalty ? 'Penal' : 'Gol'
      const minute = ev.clock?.displayValue || ''
      const teamName = ev.team?.shortDisplayName || ev.team?.displayName || ''
      return { minute, player, kind, label, side, teamName }
    })
    .filter(Boolean)

  const formLocal = homeHeader?.form ? homeHeader.form.split('').map(mapResultLetter) : []
  const formVisita = awayHeader?.form ? awayHeader.form.split('').map(mapResultLetter) : []

  const boxTeams = j.boxscore?.teams || []
  const matchTeamBox = (header, corto) =>
    boxTeams.find(
      (b) =>
        (header?.id && b.team?.id === header.id) ||
        (corto && b.team?.abbreviation?.toUpperCase() === corto.toUpperCase()),
    )
  const homeBox = matchTeamBox(homeHeader, localCorto) || boxTeams[1] || boxTeams[0]
  const awayBox = matchTeamBox(awayHeader, visitanteCorto) || boxTeams[0] || boxTeams[1]

  const statsMap = new Map()
  ;(homeBox?.statistics || []).forEach((s) =>
    statsMap.set(s.name, { name: s.name, label: STAT_LABELS[s.name] || s.label || s.name, home: s.displayValue, away: '—' }),
  )
  ;(awayBox?.statistics || []).forEach((s) => {
    const ex = statsMap.get(s.name)
    if (ex) ex.away = s.displayValue
    else statsMap.set(s.name, { name: s.name, label: STAT_LABELS[s.name] || s.label || s.name, home: '—', away: s.displayValue })
  })

  const isLiveOrFinal = state === 'in' || state === 'post'
  const priorityOrder = isLiveOrFinal
    ? ['possessionPct', 'shotsOnTarget', 'totalShots', 'wonCorners', 'foulsCommitted', 'yellowCards', 'redCards', 'saves', 'fieldGoalPct', 'threePointFieldGoalPct', 'freeThrowPct', 'totalRebounds', 'rebounds', 'assists', 'turnovers', 'steals', 'blocks']
    : ['streak', 'Last Ten Games', 'avgPoints', 'avgPointsAgainst', 'totalGoals', 'goalsConceded', 'goalDifference', 'goalAssists', 'possessionPct', 'shotsOnTarget']
  const stats = Array.from(statsMap.values())
    .sort((a, b) => {
      const ia = priorityOrder.indexOf(a.name)
      const ib = priorityOrder.indexOf(b.name)
      if (ia === -1 && ib === -1) return 0
      if (ia === -1) return 1
      if (ib === -1) return -1
      return ia - ib
    })
    .slice(0, isLiveOrFinal ? 8 : 6)

  const predictor = j.predictor?.homeTeam?.gameProjection
    ? {
        home: Number(j.predictor.homeTeam.gameProjection),
        away: Number(j.predictor.awayTeam?.gameProjection ?? 100 - Number(j.predictor.homeTeam.gameProjection)),
      }
    : null

  const injuries = (j.injuries || [])
    .map((g) => {
      const teamId = g.team?.id ? String(g.team.id) : null
      const side = teamId && homeTeamId && teamId === homeTeamId
        ? 'home'
        : teamId && awayTeamId && teamId === awayTeamId
          ? 'away'
          : 'neutral'
      return {
        team: g.team?.shortDisplayName || g.team?.displayName || 'Equipo',
        side,
        items: (g.injuries || []).slice(0, 5).map((item) => ({
          name: item.athlete?.displayName || 'Jugador',
          shortName: item.athlete?.shortName || item.athlete?.displayName || 'Jugador',
          headshot: item.athlete?.headshot?.href || null,
          jersey: item.athlete?.jersey || '',
          position: item.athlete?.position?.abbreviation || '',
          status: INJURY_STATUS[item.status] || item.status || 'En duda',
          detail: item.details?.type || item.shortComment || '',
        })),
      }
    })
    .filter((g) => g.items.length > 0)

  const leaders = (j.leaders || [])
    .map((g) => {
      const teamId = g.team?.id ? String(g.team.id) : null
      const side = teamId && homeTeamId && teamId === homeTeamId
        ? 'home'
        : teamId && awayTeamId && teamId === awayTeamId
          ? 'away'
          : 'neutral'
      return {
        team: g.team?.shortDisplayName || g.team?.displayName || 'Equipo',
        teamAbbr: g.team?.abbreviation || '',
        side,
        items: (g.leaders || []).slice(0, 3).map((cat) => {
          const top = cat.leaders?.[0]
          const ath = top?.athlete || {}
          const rawCat = cat.displayName || cat.name
          const category = LEADER_LABELS[rawCat] || rawCat
          const formatted = formatLeaderDisplay(top?.displayValue || '', category, mapping.sport)
          const jerseyImgs = pickJerseyImage(ath.jerseyImage)
          return {
            category,
            player: ath.shortName || ath.displayName || '—',
            fullName: ath.displayName || ath.shortName || '—',
            value: top?.displayValue || '',
            mainValue: formatted.main,
            subValue: formatted.sub,
            headshot: ath.headshot?.href || null,
            jerseyImgDark: jerseyImgs.dark,
            jerseyImgLight: jerseyImgs.light,
            jersey: ath.jersey || '',
            position: ath.position?.abbreviation || '',
          }
        }),
      }
    })
    .filter((g) => g.items.length > 0)

  const venue = j.gameInfo?.venue?.fullName || ''

  const lastFive = (j.lastFiveGames || [])
    .map((entry) => ({
      team: entry.team?.shortDisplayName || entry.team?.displayName || 'Equipo',
      games: (entry.events || []).slice(0, 5).map((ev) => ({
        opponent: ev.opponent?.abbreviation || ev.opponent?.shortDisplayName || 'Rival',
        score: ev.score || '',
        result: mapResultLetter(ev.gameResult || ''),
        homeAway: ev.atVs === '@' ? 'V' : 'L',
      })),
    }))
    .filter((g) => g.games.length > 0)

  const pc = j.pickcenter?.[0] || null
  const odds = pc
    ? {
        provider: pc.provider?.name || 'Referencia',
        details: pc.details || '',
        spread: pc.spread ?? null,
        overUnder: pc.overUnder ?? null,
        overOdds: pc.overOdds ?? null,
        underOdds: pc.underOdds ?? null,
      }
    : null

  const findRank = (header, corto) => {
    for (const g of j.standings?.groups || []) {
      const entries = g.standings?.entries || []
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i]
        const abbr = e.team?.abbreviation?.toUpperCase()
        if ((header?.id && e.team?.id === header.id) || (corto && abbr === corto.toUpperCase())) {
          const rankStat = (e.stats || []).find((s) => s.name === 'rank' || s.name === 'playoffSeed')
          return `#${rankStat?.displayValue || i + 1}`
        }
      }
    }
    return null
  }

  const parsed = {
    sport: mapping.sport,
    venue,
    live,
    keyEvents,
    stats,
    predictor,
    odds,
    homeRank: findRank(homeHeader, localCorto),
    awayRank: findRank(awayHeader, visitanteCorto),
    formLocal,
    formVisita,
    injuries,
    leaders,
    lastFive,
    homeRecords: (homeHeader?.record || []).map((r) => r.summary).filter(Boolean),
    awayRecords: (awayHeader?.record || []).map((r) => r.summary).filter(Boolean),
  }
  cache.set(cacheKey, { ts: Date.now(), data: parsed })
  return parsed
}
