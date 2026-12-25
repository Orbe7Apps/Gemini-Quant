import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import {
  loadHistorial,
  saveHistorial,
  registrarBoletosJornada,
  auditarPendientes,
} from './auditar_jornada.mjs'

const API_KEY = process.env.GEMINI_API_KEY
const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest'
const OUTPUT_PATH = path.resolve(process.cwd(), 'public/data/jornada.json')

if (!API_KEY) {
  console.error('❌ Falta GEMINI_API_KEY en el entorno.')
  console.error('   Defínela en tu archivo .env local o en GitHub Secrets antes de ejecutar este script.')
  process.exit(1)
}

const FEEDS = [
  // Fútbol exclusivamente europeo
  { deporte: 'futbol', sport: 'soccer', slug: 'eng.1', liga: 'Premier League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'esp.1', liga: 'LaLiga', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ita.1', liga: 'Serie A', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ger.1', liga: 'Bundesliga', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'fra.1', liga: 'Ligue 1', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.1/scoreboard' },
  { deporte: 'futbol', region: 'europa', sport: 'soccer', slug: 'por.1', liga: 'Primeira Liga', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/por.1/scoreboard' },
  { deporte: 'futbol', region: 'europa', sport: 'soccer', slug: 'ned.1', liga: 'Eredivisie', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ned.1/scoreboard' },
  // Liga Árabe y América — se analizan en bloque aislado para cero ruido en Europa
  { deporte: 'futbol', region: 'arabe', sport: 'soccer', slug: 'ksa.1', liga: 'Saudi Pro League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ksa.1/scoreboard' },
  { deporte: 'futbol', region: 'america', sport: 'soccer', slug: 'mex.1', liga: 'Liga MX', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/mex.1/scoreboard' },
  { deporte: 'futbol', region: 'america', sport: 'soccer', slug: 'usa.1', liga: 'MLS', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/usa.1/scoreboard' },
  { deporte: 'futbol', region: 'america', sport: 'soccer', slug: 'bra.1', liga: 'Brasileirão', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/bra.1/scoreboard' },
  { deporte: 'futbol', region: 'america', sport: 'soccer', slug: 'arg.1', liga: 'Liga Argentina', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/arg.1/scoreboard' },
  { deporte: 'futbol', region: 'america', sport: 'soccer', slug: 'conmebol.libertadores', liga: 'Copa Libertadores', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/conmebol.libertadores/scoreboard' },
  { deporte: 'futbol', region: 'america', sport: 'soccer', slug: 'conmebol.sudamericana', liga: 'Copa Sudamericana', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/conmebol.sudamericana/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'uefa.champions', liga: 'Champions League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'uefa.europa', liga: 'Europa League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'uefa.europa.conf', liga: 'Conference League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa.conf/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'uefa.super_cup', liga: 'UEFA Super Cup', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.super_cup/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'eng.fa', liga: 'FA Cup', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.fa/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'eng.league_cup', liga: 'Carabao Cup', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.league_cup/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'eng.charity', liga: 'Community Shield', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.charity/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'esp.copa_del_rey', liga: 'Copa del Rey', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.copa_del_rey/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'esp.super_cup', liga: 'Supercopa de España', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.super_cup/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ita.coppa_italia', liga: 'Coppa Italia', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.coppa_italia/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ita.super_cup', liga: 'Supercoppa Italiana', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.super_cup/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ger.dfb_pokal', liga: 'DFB-Pokal', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.dfb_pokal/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ger.super_cup', liga: 'DFL-Supercup', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.super_cup/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'fra.coupe_de_france', liga: 'Coupe de France', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.coupe_de_france/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'fra.super_cup', liga: 'Trophée des Champions', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.super_cup/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'por.taca.portugal', liga: 'Taça de Portugal', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/por.taca.portugal/scoreboard' },
  // Baloncesto
  { deporte: 'nba', sport: 'basketball', slug: 'nba', liga: 'NBA', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard' },
]

function getVenezuelaClock() {
  const now = new Date()
  const formatter = new Intl.DateTimeFormat('es-VE', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const parts = Object.fromEntries(formatter.formatToParts(now).map((p) => [p.type, p.value]))
  const hora = Number(parts.hour)
  let ciclo = 'Estudio inicial y auditoría (7:00 AM VET)'
  if (hora >= 15 && hora < 22) ciclo = 'Parte médico vespertino NBA (6:00 PM VET)'
  else if (hora >= 22 || hora < 5) ciclo = 'Auditoría post-jornada y calibración (3:00 AM VET)'

  return {
    nowIso: now.toISOString(),
    fecha: `${parts.year}-${parts.month}-${parts.day}`,
    fechaCompacta: `${parts.year}${parts.month}${parts.day}`,
    horaVet: `${parts.hour}:${parts.minute} VET`,
    horaNum: hora,
    ciclo,
  }
}

function getVetHour(isoDate) {
  try {
    const d = new Date(isoDate)
    const str = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Caracas',
      hour: 'numeric',
      hour12: false,
    }).format(d)
    const h = Number(str)
    return Number.isFinite(h) ? (h === 24 ? 0 : h) : null
  } catch {
    return null
  }
}

function formatVetTime(isoDate) {
  try {
    const d = new Date(isoDate)
    const str = d.toLocaleTimeString('en-US', {
      timeZone: 'America/Caracas',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
    return `${str} VET`
  } catch {
    return 'Por confirmar VET'
  }
}

function hexColor(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback
  const clean = raw.replace(/^#/, '').trim()
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toUpperCase()}`
  return fallback
}

function mapTeam(comp) {
  const t = comp?.team || {}
  const nombre = t.shortDisplayName || t.displayName || 'Equipo'
  const nombreCompleto = t.displayName && t.displayName !== nombre ? t.displayName : undefined
  const ciudad = t.location && t.location !== nombre ? t.location : undefined
  return {
    nombre,
    ...(nombreCompleto ? { nombreCompleto } : {}),
    ...(ciudad ? { ciudad } : {}),
    corto: (t.abbreviation || t.shortDisplayName?.slice(0, 3) || 'EQ').toUpperCase().slice(0, 3),
    color: hexColor(t.color, '#1E293B'),
    secundario: hexColor(t.alternateColor, '#FFFFFF'),
    logo: t.logo || t.logos?.[0]?.href || '',
    record: comp?.records?.[0]?.summary || '',
  }
}

async function fetchRealScoreboard(fechaCompacta) {
  const results = await Promise.all(
    FEEDS.map(async (feed) => {
      try {
        const res = await fetch(`${feed.url}?dates=${fechaCompacta}`, {
          headers: { 'User-Agent': 'GeminiQuant/1.0' },
        })
        if (!res.ok) return []
        const json = await res.json()
        const events = Array.isArray(json.events) ? json.events : []
        return events
          .map((ev) => {
            const comp = ev.competitions?.[0]
            if (!comp?.competitors || comp.competitors.length < 2) return null
            const home = comp.competitors.find((c) => c.homeAway === 'home') || comp.competitors[0]
            const away = comp.competitors.find((c) => c.homeAway === 'away') || comp.competitors[1]
            const state = ev.status?.type?.state || 'pre' // pre | in | post
            const local = mapTeam(home)
            const visitante = mapTeam(away)
            const estado =
              state === 'pre' ? 'pre-partido' : state === 'in' ? 'en-curso' : 'finalizado'
            const estadoTexto =
              state === 'pre'
                ? feed.deporte === 'futbol'
                  ? 'Pre-partido · Sujeto a onces'
                  : 'Pre-partido · Revisar parte médico'
                : state === 'in'
                  ? 'En curso · Bloqueado pre-partido'
                  : 'Finalizado · Bloqueado pre-partido'

            const scoreLocal = home.score
            const scoreVis = away.score
            const recInfo =
              local.record || visitante.record
                ? `Récord ${local.record || '—'} vs ${visitante.record || '—'}`
                : ''
            const scoreInfo =
              state !== 'pre' && scoreLocal !== undefined && scoreVis !== undefined
                ? `Marcador: ${scoreLocal}-${scoreVis}`
                : ''
            const venue = comp.venue?.fullName || ''
            const contexto = [venue, recInfo, scoreInfo].filter(Boolean).join(' · ')

            return {
              id: `${feed.deporte}-${ev.id}`,
              deporte: feed.deporte,
              region: feed.region || (feed.deporte === 'nba' ? 'nba' : 'europa'),
              liga: feed.liga,
              horaUtc: ev.date,
              horaVet: formatVetTime(ev.date),
              estado,
              estadoTexto,
              local: {
                nombre: local.nombre,
                corto: local.corto,
                color: local.color,
                secundario: local.secundario,
                logo: local.logo,
                record: local.record,
              },
              visitante: {
                nombre: visitante.nombre,
                corto: visitante.corto,
                color: visitante.color,
                secundario: visitante.secundario,
                logo: visitante.logo,
                record: visitante.record,
              },
              localRecord: local.record,
              visitanteRecord: visitante.record,
              contexto: contexto || `${feed.liga} · Partido oficial`,
              filtro: state === 'pre' ? 'aprobado' : 'bloqueado',
            }
          })
          .filter(Boolean)
      } catch {
        return []
      }
    }),
  )

  return results
    .flat()
    .sort((a, b) => new Date(a.horaUtc).getTime() - new Date(b.horaUtc).getTime())
}

async function fetchYesterdayNbaTeams(fechaIso) {
  try {
    const d = new Date(`${fechaIso}T12:00:00-04:00`)
    d.setDate(d.getDate() - 1)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const res = await fetch(
      `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=${y}${m}${day}`,
      { headers: { 'User-Agent': 'GeminiQuant/1.0' } },
    )
    if (!res.ok) return new Set()
    const j = await res.json()
    const played = new Set()
    for (const ev of j.events || []) {
      const comps = ev.competitions?.[0]?.competitors || []
      for (const c of comps) {
        if (c.team?.abbreviation) played.add(c.team.abbreviation.toUpperCase())
      }
    }
    return played
  } catch {
    return new Set()
  }
}

function extractStandingSummary(standings, teamId, corto) {
  const groups = standings?.groups || []
  for (const g of groups) {
    const entries = g.standings?.entries || []
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i]
      const abbr = e.team?.abbreviation?.toUpperCase()
      if ((teamId && e.team?.id === teamId) || (corto && abbr === corto.toUpperCase())) {
        const rankStat = (e.stats || []).find((s) => s.name === 'rank' || s.name === 'playoffSeed')
        const ptsStat = (e.stats || []).find((s) => s.name === 'points')
        const winPct = (e.stats || []).find((s) => s.name === 'winPercent')
        return {
          posicion: rankStat?.displayValue || String(i + 1),
          grupo: g.header || g.name || '',
          puntos: ptsStat?.displayValue || null,
          winPct: winPct?.displayValue || null,
        }
      }
    }
  }
  return null
}

function classifyCompetitionType(deporte, liga) {
  if (deporte === 'nba') return 'nba'
  const l = String(liga || '').toLowerCase()
  if (l.includes('cup') || l.includes('copa') || l.includes('taça') || l.includes('pokal')) return 'copa'
  if (l.includes('champions') || l.includes('europa') || l.includes('conference')) return 'europeo'
  return 'liga'
}

function shortenCompetition(raw) {
  if (!raw || typeof raw !== 'string') return ''
  return raw
    .replace(/^\d{4}-\d{2}\s+/i, '')
    .replace(/^English\s+/i, '')
    .replace(/^Spanish\s+/i, '')
    .replace(/^Italian\s+/i, '')
    .replace(/^German\s+/i, '')
    .replace(/^French\s+/i, '')
    .replace(/^Portuguese\s+/i, '')
    .trim()
}

function calcDaysDiff(fromIso, toIso) {
  if (!fromIso || !toIso) return null
  const a = new Date(fromIso).getTime()
  const b = new Date(toIso).getTime()
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null
  return Math.max(0, Math.round((a - b) / 86400000))
}

function buildRotationSignal(match, ultimos5Raw, b2bLocal, b2bVisita) {
  const tipoCompeticion = classifyCompetitionType(match.deporte, match.liga)
  const localKey = match.local.nombre.toLowerCase()
  const visitaKey = match.visitante.nombre.toLowerCase()

  const getTeamInfo = (nameKey) => {
    const entry = (ultimos5Raw || []).find((e) => {
      const n = (e.team?.shortDisplayName || e.team?.displayName || '').toLowerCase()
      return n && (n === nameKey || n.includes(nameKey) || nameKey.includes(n))
    })
    const events = [...(entry?.events || [])]
      .filter((ev) => ev.gameDate && new Date(ev.gameDate).getTime() < new Date(match.horaUtc).getTime())
      .sort((a, b) => new Date(b.gameDate).getTime() - new Date(a.gameDate).getTime())
    const lastEv = events[0]
    const diasDescanso = lastEv ? calcDaysDiff(match.horaUtc, lastEv.gameDate) : null
    const juegosUlt4d = events.filter((ev) => {
      const diff = calcDaysDiff(match.horaUtc, ev.gameDate)
      return diff !== null && diff <= 4
    }).length
    const compDistintas = [
      ...new Set(
        events
          .slice(0, 5)
          .map((ev) => shortenCompetition(ev.competitionName || ev.leagueAbbreviation || ''))
          .filter(Boolean),
      ),
    ]
    return { diasDescanso, juegosUlt4d, compDistintas }
  }

  const loc = getTeamInfo(localKey)
  const vis = getTeamInfo(visitaKey)

  let riesgoRotacion = 'bajo'
  if (match.deporte === 'futbol') {
    const minRest = Math.min(loc.diasDescanso ?? 99, vis.diasDescanso ?? 99)
    if (tipoCompeticion === 'copa') riesgoRotacion = 'alto (copa: posible equipo mixto/suplente)'
    else if (tipoCompeticion === 'europeo' && minRest <= 3) riesgoRotacion = 'alto (torneo UEFA + <=3d descanso)'
    else if (tipoCompeticion === 'europeo') riesgoRotacion = 'medio (torneo UEFA: posible gestión de minutos)'
    else if (minRest <= 3) riesgoRotacion = 'medio-alto (<=3d descanso desde último juego)'
    else if (loc.compDistintas.length > 1 || vis.compDistintas.length > 1) {
      riesgoRotacion = 'medio (rotación por doble competición)'
    }
  } else if (match.deporte === 'nba') {
    const max4d = Math.max(loc.juegosUlt4d, vis.juegosUlt4d)
    if (b2bLocal && b2bVisita) riesgoRotacion = 'alto (doble B2B)'
    else if (b2bLocal || b2bVisita) riesgoRotacion = 'medio-alto (B2B: posible descanso/restricción)'
    else if (max4d >= 3) riesgoRotacion = 'medio (3+ juegos en 4 días)'
  }

  return {
    tipoCompeticion,
    diasDescansoLocal: loc.diasDescanso,
    diasDescansoVisita: vis.diasDescanso,
    riesgoRotacion,
  }
}

async function fetchMatchSummaryContext(match, yesterdayNbaTeams) {
  const feed = FEEDS.find((f) => f.liga === match.liga && f.deporte === match.deporte)
  const eventId = String(match.id).split('-').pop()
  if (!feed || !/^\d+$/.test(eventId)) return null

  try {
    const res = await fetch(
      `https://site.api.espn.com/apis/site/v2/sports/${feed.sport}/${feed.slug}/summary?event=${eventId}`,
      { headers: { 'User-Agent': 'GeminiQuant/1.0' } },
    )
    if (!res.ok) return null
    const j = await res.json()

    const headerComps = j.header?.competitions?.[0]?.competitors || []
    const homeH = headerComps.find((c) => c.homeAway === 'home') || headerComps[0]
    const awayH = headerComps.find((c) => c.homeAway === 'away') || headerComps[1]

    const boxTeams = j.boxscore?.teams || []
    const pickStats = (header, corto, names) => {
      const box = boxTeams.find(
        (b) =>
          (header?.id && b.team?.id === header.id) ||
          (corto && b.team?.abbreviation?.toUpperCase() === corto.toUpperCase()),
      )
      const out = {}
      ;(box?.statistics || []).forEach((s) => {
        if (names.includes(s.name)) out[s.name] = s.displayValue
      })
      return out
    }

    const wanted =
      match.deporte === 'futbol'
        ? [
            'totalGoals',
            'goalsConceded',
            'goalDifference',
            'goalAssists',
            'shotsOnTarget',
            'totalShots',
            'possessionPct',
            'wonCorners',
          ]
        : [
            'streak',
            'Last Ten Games',
            'avgPoints',
            'avgPointsAgainst',
            'fieldGoalPct',
            'threePointFieldGoalPct',
            'turnovers',
            'totalRebounds',
            'freeThrowPct',
          ]

    const predictor = j.predictor?.homeTeam?.gameProjection
      ? {
          localPct: Number(j.predictor.homeTeam.gameProjection),
          visitaPct: Number(
            j.predictor.awayTeam?.gameProjection ??
              100 - Number(j.predictor.homeTeam.gameProjection),
          ),
        }
      : null

    const bajas = (j.injuries || [])
      .map((g) => ({
        equipo: g.team?.shortDisplayName || g.team?.displayName || 'Equipo',
        jugadores: (g.injuries || [])
          .slice(0, 4)
          .map((it) => `${it.athlete?.displayName || 'Jugador'} (${it.status || 'Duda'})`),
      }))
      .filter((g) => g.jugadores.length > 0)

    const ultimos5 = (j.lastFiveGames || [])
      .map((entry) => ({
        equipo: entry.team?.shortDisplayName || entry.team?.displayName || 'Equipo',
        juegos: (entry.events || [])
          .filter((ev) => !match.horaUtc || !ev.gameDate || new Date(ev.gameDate).getTime() < new Date(match.horaUtc).getTime())
          .sort((a, b) => new Date(b.gameDate || 0).getTime() - new Date(a.gameDate || 0).getTime())
          .slice(0, 5)
          .map((ev) => {
            const comp = shortenCompetition(ev.competitionName || ev.leagueAbbreviation || '')
            const diff = calcDaysDiff(match.horaUtc, ev.gameDate)
            const extra = [comp, diff !== null ? `${diff}d` : ''].filter(Boolean).join(',')
            return `${ev.gameResult || '?'}:${ev.score || ''}${extra ? `(${extra})` : ''}`
          }),
      }))
      .filter((g) => g.juegos.length > 0)

    const pc = j.pickcenter?.[0] || null
    const lineaMercado = pc
      ? {
          proveedor: pc.provider?.name || 'Referencia',
          detalle: pc.details || null,
          spread: pc.spread ?? null,
          overUnder: pc.overUnder ?? null,
          overOdds: pc.overOdds ?? null,
          underOdds: pc.underOdds ?? null,
          homeMoneyLine: pc.homeTeamOdds?.moneyLine ?? null,
          awayMoneyLine: pc.awayTeamOdds?.moneyLine ?? null,
        }
      : null

    const b2bLocal =
      match.deporte === 'nba' && yesterdayNbaTeams?.has(match.local.corto.toUpperCase())
    const b2bVisita =
      match.deporte === 'nba' && yesterdayNbaTeams?.has(match.visitante.corto.toUpperCase())

    const rotacion = buildRotationSignal(match, j.lastFiveGames, b2bLocal, b2bVisita)

    const tablaLocal = extractStandingSummary(j.standings, homeH?.id, match.local.corto)
    const tablaVisita = extractStandingSummary(j.standings, awayH?.id, match.visitante.corto)

    const splitsLocal = (homeH?.record || []).map((r) => `${r.type || 'gen'}:${r.summary}`).filter(Boolean)
    const splitsVisita = (awayH?.record || []).map((r) => `${r.type || 'gen'}:${r.summary}`).filter(Boolean)

    const lideres = (j.leaders || [])
      .map((g) => ({
        equipo: g.team?.shortDisplayName || g.team?.displayName || 'Equipo',
        top: (g.leaders || []).slice(0, 2).map((cat) => {
          const top = cat.leaders?.[0]
          return `${cat.displayName || cat.name}: ${top?.athlete?.shortName || top?.athlete?.displayName || '—'} (${top?.displayValue || ''})`
        }),
      }))
      .filter((g) => g.top.length > 0)

    return {
      formaLocal: homeH?.form || null,
      formaVisita: awayH?.form || null,
      splitsLocal,
      splitsVisita,
      predictor,
      lineaMercado,
      b2bLocal: match.deporte === 'nba' ? Boolean(b2bLocal) : undefined,
      b2bVisita: match.deporte === 'nba' ? Boolean(b2bVisita) : undefined,
      rotacion,
      tablaLocal,
      tablaVisita,
      statsLocal: pickStats(homeH, match.local.corto, wanted),
      statsVisita: pickStats(awayH, match.visitante.corto, wanted),
      lideres,
      bajas,
      ultimos5,
    }
  } catch {
    return null
  }
}

const SYSTEM_FUTBOL = `
Eres el motor cuantitativo especializado en FÚTBOL EUROPEO de Apex Quant.
Tu trabajo NO es vender picks seguros ni sonar optimista: es encontrar ventaja estadística REAL en ligas y copas europeas, auditar riesgos tácticos y descartar trampas del mercado.

Recibirás únicamente partidos REALES pre-partido de Fútbol Europeo con récords, splits local/visita, tabla, forma, últimos 5 juegos (competición y días de descanso), señal de "rotacion", métricas de temporada (goles, recibidos, diferencia, asistencias, tiros, tiros al arco, posesión, córners), líderes, líneas de referencia ("lineaMercado": detalle/overUnder/cuotas), bajas y proyección ESPN.

Responde EXCLUSIVAMENTE con un objeto JSON válido (sin markdown ni texto extra):
1. SOLO usa partidos con "id" existente en la lista recibida.
2. En CADA selección de "dobleSegura", "combinada1" y "combinada2" incluye:
   - "nota": tesis estadística concisa (2 frases) con 2–3 datos REALES recibidos.
   - "riesgo": contra-análisis CRÍTICO (1–2 frases) explicando qué puede hacer fallar la jugada (bloque bajo, rotación en copa, falta de gol, etc.).
   - "edge": lectura frente a "lineaMercado" o por qué la línea elegida protege mejor el riesgo.
3. Reglas estrictas de Fútbol Europeo:
   - Veto al -1.5: prefiere "Gana + Más de 1.5 goles", "1X", "X2", "DNB" o "Más de 1.5 goles".
   - Filtro estricto BTTS (Ambos Anotan): PROHIBIDO en "dobleSegura" (solo permitido en "combinada2"). Exige simultáneamente: ambos equipos promediando >= 1.2 goles a favor y >= 1.0 en contra por PJ, referentes ofensivos disponibles (sin baja crítica en ataque), SIN copa ni rotación/descanso <= 3 días, y "lineaMercado.overUnder" >= 2.5. Si falta cualquiera de estas condiciones, reemplaza por "Más de 1.5 goles", "1X/X2" o "DNB".
   - Local cubriendo empate = "1X". Visitante cubriendo empate = "X2" o "DNB".
   - Piso mínimo de valor (-350): PROHIBIDO recomendar "1X", "X2" o "ML" en mega-favoritos (cuota más fuerte que -350). En esos casos usa "Gana + Más de 1.5/2.5 goles", "Más de 2.5 goles", "1H" o descarta el partido.
   - Rotación por competición: en copas ("copa") o <=3 días de descanso / doble torneo UEFA, asume equipo mixto y baja probabilidad o márcalo como "trampa".
   - Sé duro con las probabilidades (ej. 58–74%, sin inflar).
   - Marca en "trampa" partidos con paridad engañosa, copa de alto ruido o bajas ofensivas críticas. Cualquier partido con "trampaForzada" está BLOQUEADO.
4. Regla híbrida de no repetición:
   - Con 5+ partidos limpios: NO repitas ningún "partidoId" entre Doble Segura, Combinada 1 y Combinada 2.
   - Con <5 partidos limpios: "combinada1" puede reutilizar MÁXIMO 1 partido de "dobleSegura".
   - "combinada2" (Mejor Pago) NUNCA repite partidos de "dobleSegura".
5. No inventes datos ni mezcles estadísticas de otros partidos. Respeta "leccionesPrevias" si viene incluido.
`.trim()

const SYSTEM_INTERNACIONAL = `
Eres el motor cuantitativo especializado en FÚTBOL INTERNACIONAL (Saudi Pro League, Liga MX, MLS, Brasileirão, Liga Argentina, Copa Libertadores y Copa Sudamericana) de Apex Quant.
Aplica rigor EXTRA anti-ruido porque estas ligas tienen mayor varianza de viaje, altura, localía y menor cobertura de cuotas/bajas en ESPN:
- Si un partido NO trae "lineaMercado" ni estadísticas suficientes, NO inventes datos ni fuerces jugada: márcalo en "trampa" o descártalo.
- Veto al -1.5: prefiere "1X", "X2", "DNB", "Gana + Más de 1.5 goles" o "Más de 1.5/2.5 goles" cuando haya respaldo real.
- Piso mínimo de valor (-350): prohibido recomendar 1X/X2/ML en mega-favoritos (<= -350).
- En "dobleSegura", "combinada1" y "combinada2" devuelve SOLO picks de altísima convicción real (máximo 1–2 por boleto, o vacío si no hay valor).
- En CADA selección incluye "nota", "riesgo" y "edge" citando únicamente datos REALES recibidos.
- Cualquier partido con "trampaForzada" está BLOQUEADO.
- Responde EXCLUSIVAMENTE con JSON válido (sin markdown ni texto extra).
`.trim()

const SYSTEM_NBA = `
Eres el motor cuantitativo especializado en BALONCESTO NBA de Apex Quant.
Tu trabajo NO es vender picks seguros ni dar solo hándicaps por inercia: es elegir el mercado más seguro y rentable en NBA combinando análisis estadístico, fatiga, bajas y lectura de cuotas reales.

Recibirás únicamente partidos REALES pre-partido de NBA con récords, splits local/visita, tabla, forma, últimos 5 juegos, señal de "rotacion", métricas de temporada (pts favor/contra, TC%, 3P%, TL%, pérdidas/turnovers, rebotes, racha, últimos 10), líderes, líneas de referencia ("lineaMercado": spread/overUnder/homeMoneyLine/awayMoneyLine), bandera exacta B2B, bajas y proyección ESPN.

Responde EXCLUSIVAMENTE con un objeto JSON válido (sin markdown ni texto extra):
1. SOLO usa partidos con "id" existente en la lista recibida.
2. En CADA selección de "dobleSegura", "combinada1" y "combinada2" incluye:
   - "nota": tesis estadística concisa (2 frases) con 2–3 datos REALES recibidos (splits, pts favor/contra, TC%/3P%, pérdidas, rebotes, bajas, B2B).
   - "riesgo": contra-análisis CRÍTICO (1–2 frases) con el riesgo real (varianza de triples, desgaste B2B, garbage time en 4Q, dependencia de una estrella).
   - "edge": lectura crítica frente a "lineaMercado" (spread/total/ML) explicando por qué este mercado es superior a otras opciones.
3. Árbol de decisión obligatorio de mercado NBA (PROHIBIDO encerrarte solo en hándicaps/spreads):
   - "ML" (Moneyline): PRIORIZAR cuando el favorito tenga spread moderado (-1.5 a -6.0) y cuota ML >= -350 (ej. -160 a -240). Es más seguro ganar por 1 pt y se beneficia del Pago Anticipado (+20 pts arriba).
   - "1H" (1ra Mitad): PRIORIZAR cuando |spread| >= 8.5 o haya riesgo de garbage time / desgaste B2B en el 4.º cuarto.
   - "Totales (Más de / Menos de)": EVALUAR SIEMPRE comparando "avgPoints" + "avgPointsAgainst" contra "overUnder" oficial (tope ±4.5 pts) y considerando "turnovers", "totalRebounds", "threePointFieldGoalPct" y B2B.
   - "Spread completo": usar SOLO si la ventaja estadística, descanso y bajas superan claramente la línea.
   - Diversifica mercados cuando haya oportunidad real (ML + 1H + Totales + Spread corto).
4. Veto estricto de valor y seguridad:
   - Piso mínimo (-350): PROHIBIDO recomendar "ML" puro cuando el equipo tenga cuota <= -350 (mega-favorito). Usa 1H o alternativa con valor, o descarta el partido.
   - Tope ±4.5 pts en líneas alternativas de totales respecto al "overUnder" oficial.
   - Penaliza equipos en B2B (especialmente visitantes) o 3+ juegos en 4 días y revisa siempre bajas de líderes clave.
   - Marca en "trampa" partidos con doble B2B, bajas múltiples en ambos lados o paridad ruidosa. Cualquier partido con "trampaForzada" está BLOQUEADO.
5. Regla híbrida de no repetición:
   - Con 5+ partidos limpios: NO repitas ningún "partidoId" entre Doble Segura, Combinada 1 y Combinada 2.
   - Con <5 partidos limpios: "combinada1" puede reutilizar MÁXIMO 1 partido de "dobleSegura".
   - "combinada2" (Mejor Pago) NUNCA repite partidos de "dobleSegura".
6. No inventes datos ni mezcles estadísticas de otros partidos. Respeta "leccionesPrevias" si viene incluido.
`.trim()

const SYSTEM_SONADOR = `
Eres el estructurador de boletos de alto rendimiento (Parley Soñador y SGP) de Apex Quant.
Recibirás únicamente partidos YA FILTRADOS Y LIMPIOS (ninguno de "trampa") de Fútbol Europeo y NBA con sus métricas y líneas reales.
Responde EXCLUSIVAMENTE con un objeto JSON válido (sin markdown ni texto extra).
- "parleySonador": 5 a 7 selecciones limpias, máximo 1 jugada por partido, priorizando correlación positiva y diversidad de mercados (ML, 1X/X2, 1H, Totales, Gana +1.5).
- "parleySonadorCombinado" (SGP alto riesgo): 6 a 10 selecciones limpias permitiendo 2+ jugadas correlacionadas dentro del MISMO partido. Equilibra Fútbol y NBA cuando ambos estén disponibles.
- Respeta siempre el piso de valor (-350) en ML/1X/X2 y el tope ±4.5 pts en totales NBA.
- No inventes IDs ni partidos. Probabilidades realistas entre 45 y 86.
`.trim()

async function callGeminiJson({ systemInstruction, userPrompt, candidateModels, label }) {
  let res = null
  let lastErr = null
  let usedModel = candidateModels[0]
  for (const candidate of candidateModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidate)}:generateContent?key=${encodeURIComponent(API_KEY)}`
    console.log(`🧠 [${label}] Analizando con Gemini (${candidate}, temp=0, sin googleSearch)...`)
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(60000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0,
              responseMimeType: 'application/json',
            },
          }),
        })
        lastErr = null
      } catch (err) {
        res = null
        lastErr = err
        console.warn(`   [${label}] ${candidate} fallo de red/timeout (intento ${attempt}/2): ${err?.message || err}.`)
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 2000))
          continue
        }
        break
      }
      if (res.ok) {
        usedModel = candidate
        break
      }
      if (res.status !== 503 && res.status !== 500 && res.status !== 429) break
      console.warn(`   [${label}] ${candidate} devolvió HTTP ${res.status} (intento ${attempt}/2). Reintentando en 2s...`)
      await new Promise((r) => setTimeout(r, 2000))
    }
    if (res?.ok) break
  }

  if (!res || !res.ok) {
    const errText = res ? await res.text() : (lastErr?.message || 'Sin respuesta')
    throw new Error(`Error API Gemini [${label}] (${res?.status ?? 'ERR'}): ${errText}`)
  }

  const payload = await res.json()
  const text = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || ''
  if (!text) throw new Error(`Gemini [${label}] devolvió una respuesta vacía.`)

  return { parsed: extractJson(text), usedModel }
}

function extractJson(text) {
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim()
  const firstBrace = cleaned.indexOf('{')
  const lastBrace = cleaned.lastIndexOf('}')
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error('La respuesta de Gemini no contiene JSON válido.')
  }
  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1))
}

function calcJointProb(selecciones) {
  if (!Array.isArray(selecciones) || selecciones.length === 0) return 0
  const prod = selecciones.reduce((acc, s) => acc * ((Number(s.probabilidad) || 50) / 100), 1)
  return Number((prod * 100).toFixed(1))
}

function parseSoccerMoneyline(detalle) {
  if (!detalle || typeof detalle !== 'string') return null
  const m = detalle.match(/([A-Z]{2,5})\s*([+-]\d{3,4})\b/)
  if (!m) return null
  return { abbr: m[1], odds: Number(m[2]) }
}

function parseRecordStats(deporte, recordStr) {
  if (!recordStr || typeof recordStr !== 'string') return null
  const parts = recordStr.trim().split('-').map((n) => Number(n))
  if (parts.some((n) => !Number.isFinite(n))) return null
  if (deporte === 'futbol' && parts.length === 3) {
    const [w, d, l] = parts
    const games = w + d + l
    if (games === 0) return null
    return { games, ptsPct: (w * 3 + d) / (games * 3), record: recordStr }
  }
  if (deporte === 'nba' && parts.length === 2) {
    const [w, l] = parts
    const games = w + l
    if (games === 0) return null
    return { games, ptsPct: w / games, record: recordStr }
  }
  return null
}

function countOutInjuries(bajas, teamName) {
  if (!Array.isArray(bajas) || !teamName) return 0
  const key = teamName.toLowerCase()
  const group = bajas.find((g) => {
    const n = String(g.equipo || '').toLowerCase()
    return n && (n === key || n.includes(key) || key.includes(n))
  })
  if (!group || !Array.isArray(group.jugadores)) return 0
  return group.jugadores.filter((j) => /\b(out|fuera|baja)\b/i.test(String(j))).length
}

function computeDeterministicTrampa(match, extra) {
  if (!match || match.estado !== 'pre-partido') return null

  if (match.deporte === 'futbol') {
    const ml = parseSoccerMoneyline(extra?.lineaMercado?.detalle)
    const loc = parseRecordStats('futbol', match.localRecord || match.local?.record)
    const vis = parseRecordStats('futbol', match.visitanteRecord || match.visitante?.record)
    if (
      ml &&
      ml.odds <= -180 &&
      loc &&
      vis &&
      loc.games >= 6 &&
      vis.games >= 6 &&
      Math.abs(loc.ptsPct - vis.ptsPct) <= 0.08
    ) {
      return `Filtro automático Anti-Trampa: paridad real en récords (${loc.record} vs ${vis.record}) con cuota favorita excesiva (${ml.abbr} ${ml.odds}).`
    }
  }

  if (match.deporte === 'nba') {
    if (extra?.b2bLocal && extra?.b2bVisita) {
      return 'Filtro automático Anti-Trampa: doble B2B (ambos equipos jugaron ayer), alta fatiga y varianza de rotación.'
    }
    const spread = Math.abs(Number(extra?.lineaMercado?.spread))
    const outLoc = countOutInjuries(extra?.bajas, match.local?.nombre)
    const outVis = countOutInjuries(extra?.bajas, match.visitante?.nombre)
    if (Number.isFinite(spread) && spread <= 4.5 && outLoc >= 2 && outVis >= 2) {
      return `Filtro automático Anti-Trampa: partido cerrado (spread ${spread}) con múltiples bajas confirmadas en ambos equipos (${outLoc} vs ${outVis} Out).`
    }
  }

  return null
}

function isBannedLowValueMarket(match, mercado, extra) {
  if (!match) return null
  const text = String(mercado || '').toLowerCase()
  const isPureMl =
    /\b(ml|moneyline|gana|victoria)\b/i.test(text) &&
    !/\+|y\s+m[aá]s|m[aá]s\s+de|menos\s+de|over|under|h[aá]ndicap|spread|1h|1ra|mitad|c[oó]rner/i.test(text)

  const homeMl = Number(extra?.lineaMercado?.homeMoneyLine)
  const awayMl = Number(extra?.lineaMercado?.awayMoneyLine)
  const parsedMl = parseSoccerMoneyline(extra?.lineaMercado?.detalle)
  const candidates = [homeMl, awayMl, parsedMl?.odds].filter((n) => Number.isFinite(n))
  const worstFav = candidates.length > 0 ? Math.min(...candidates) : null

  if (match.deporte === 'futbol') {
    if (worstFav === null || worstFav > -350) return null
    const isDoubleChance = /\b(1x|x2|doble oportunidad|gana o empata|empata o gana)\b/i.test(text)
    if (isDoubleChance || isPureMl) {
      return `Cuota bloqueada (${worstFav} <= -350): "${mercado}" no aporta valor mínimo.`
    }
    return null
  }

  if (match.deporte === 'nba') {
    if (worstFav === null || worstFav > -350) return null
    const hasSpreadOrTotal = /[+-]\d+(?:\.\d+)?|m[aá]s\s+de|menos\s+de|over|under|1h|1ra|mitad/i.test(text)
    if (isPureMl && !hasSpreadOrTotal) {
      return `Cuota NBA bloqueada (${worstFav} <= -350): "${mercado}" es mega-favorito sin valor mínimo.`
    }
    return null
  }

  return null
}

function isExtremeAltTotal(match, mercado, extra) {
  if (!match || match.deporte !== 'nba') return null
  const ou = Number(extra?.lineaMercado?.overUnder)
  if (!Number.isFinite(ou) || ou <= 0) return null
  const text = String(mercado || '')
  const m = text.match(/(?:m[aá]s\s+de|menos\s+de|over|under)\s*(\d{2,3}(?:\.\d+)?)/i)
  if (!m) return null
  const pickedLine = Number(m[1])
  if (!Number.isFinite(pickedLine)) return null
  const diff = Math.abs(pickedLine - ou)
  if (diff > 4.5) {
    return `Línea alternativa NBA bloqueada ("${mercado}" vs O/U real ${ou}, desviación ${diff.toFixed(1)} pts > 4.5).`
  }
  return null
}

function sanitizeOutput(analysis, cartelera, enrichedById = new Map(), deterministicTrampas = new Map()) {
  const byId = new Map(cartelera.map((m) => [m.id, m]))
  const preIds = new Set(cartelera.filter((m) => m.estado === 'pre-partido').map((m) => m.id))

  const sanitizeTrampa = (deporte, arr) => {
    const seen = new Set()
    const out = []
    for (const [id, motivo] of deterministicTrampas.entries()) {
      const m = byId.get(id)
      if (!m || m.deporte !== deporte) continue
      m.filtro = 'trampa'
      seen.add(id)
      out.push({
        partidoId: m.id,
        liga: m.liga,
        local: m.local,
        visitante: m.visitante,
        motivo,
      })
    }
    for (const t of Array.isArray(arr) ? arr : []) {
      if (!byId.has(t.partidoId) || seen.has(t.partidoId)) continue
      const m = byId.get(t.partidoId)
      if (m.deporte !== deporte) continue
      m.filtro = 'trampa'
      seen.add(t.partidoId)
      out.push({
        partidoId: m.id,
        liga: m.liga,
        local: m.local,
        visitante: m.visitante,
        motivo: t.motivo || 'Partido marcado con alto ruido/paridad por el filtro Anti-Escudo.',
      })
    }
    return out
  }

  const futbolTrampa = sanitizeTrampa('futbol', analysis.futbol?.trampa)
  const nbaTrampa = sanitizeTrampa('nba', analysis.nba?.trampa)
  const trampaIds = new Set([...futbolTrampa, ...nbaTrampa].map((t) => t.partidoId))

  const isPickAllowed = (s, usedIds, allowRepeatPartido, ticketLabel, overlapOpts = null) => {
    if (!s || !preIds.has(s.partidoId)) return false
    if (trampaIds.has(s.partidoId)) {
      console.warn(`   [GUARDRAIL:${ticketLabel}] Rechazado ${s.partidoId} (${s.mercado}): partido en trampa.`)
      return false
    }
    if (!allowRepeatPartido && usedIds.has(s.partidoId)) {
      console.warn(`   [GUARDRAIL:${ticketLabel}] Rechazado duplicado ${s.partidoId} (${s.mercado}).`)
      return false
    }
    if (overlapOpts) {
      if (overlapOpts.forbiddenIds?.has(s.partidoId)) {
        console.warn(`   [GUARDRAIL:${ticketLabel}] Rechazado ${s.partidoId}: no puede repetir partido de Doble Segura.`)
        return false
      }
      if (overlapOpts.sharedFromDobleIds?.has(s.partidoId)) {
        if (overlapOpts.sharedUsed >= overlapOpts.maxShared) {
          console.warn(`   [GUARDRAIL:${ticketLabel}] Rechazado ${s.partidoId}: excede el máximo de ${overlapOpts.maxShared} partido(s) compartido(s) con Doble Segura.`)
          return false
        }
        overlapOpts.sharedUsed += 1
      }
    }
    const m = byId.get(s.partidoId)
    const extra = enrichedById.get(s.partidoId)
    const lowValErr = isBannedLowValueMarket(m, s.mercado, extra)
    if (lowValErr) {
      console.warn(`   [GUARDRAIL:${ticketLabel}] ${lowValErr}`)
      return false
    }
    const altTotalErr = isExtremeAltTotal(m, s.mercado, extra)
    if (altTotalErr) {
      console.warn(`   [GUARDRAIL:${ticketLabel}] ${altTotalErr}`)
      return false
    }
    usedIds.add(s.partidoId)
    return true
  }

  const sanitizeTicket = (ticket, fallbackTitle, fallbackSub, uDiv, uUnico, ticketLabel, overlapOpts = null) => {
    const rawSels = Array.isArray(ticket?.selecciones) ? ticket.selecciones : []
    const usedIds = new Set()
    const selecciones = rawSels
      .filter((s) => isPickAllowed(s, usedIds, false, ticketLabel, overlapOpts))
      .map((s) => {
        const m = byId.get(s.partidoId)
        return {
          partidoId: m.id,
          liga: m.liga,
          local: m.local,
          visitante: m.visitante,
          mercado: s.mercado || '1X / ML',
          probabilidad: Math.max(45, Math.min(86, Math.round(Number(s.probabilidad) || 65))),
          nota: s.nota || '',
          riesgo: s.riesgo || '',
          edge: s.edge || '',
        }
      })

    return {
      titulo: ticket?.titulo || fallbackTitle,
      subtitulo:
        selecciones.length === 0
          ? 'Sin jugadas de valor tras filtros de calidad'
          : ticket?.subtitulo || fallbackSub,
      unidades: uDiv,
      unidadesUnSoloDeporte: uUnico,
      probConjunta: calcJointProb(selecciones),
      selecciones,
    }
  }

  const sanitizeSportTickets = (deporte, rawSport, dobleSub, comb1Sub, comb2Sub, uDobleDiv, uDobleUnico) => {
    const cleanCount = cartelera.filter(
      (m) => m.deporte === deporte && m.estado === 'pre-partido' && !trampaIds.has(m.id),
    ).length

    const dobleSegura = sanitizeTicket(
      rawSport?.dobleSegura,
      'Doble Segura · 2 Jugadas',
      dobleSub,
      uDobleDiv,
      uDobleUnico,
      `${deporte}.dobleSegura`,
    )
    const dobleIds = new Set(dobleSegura.selecciones.map((s) => s.partidoId))

    const comb1Overlap =
      cleanCount >= 5
        ? { forbiddenIds: dobleIds }
        : { sharedFromDobleIds: dobleIds, maxShared: 1, sharedUsed: 0 }

    const combinada1 = sanitizeTicket(
      rawSport?.combinada1,
      'Combinada 1 · La Más Segura · 3 Jugadas',
      comb1Sub,
      0.5,
      1.0,
      `${deporte}.combinada1`,
      comb1Overlap,
    )
    const comb1Ids = new Set(combinada1.selecciones.map((s) => s.partidoId))

    const comb2Forbidden =
      cleanCount >= 7 ? new Set([...dobleIds, ...comb1Ids]) : dobleIds

    const combinada2 = sanitizeTicket(
      rawSport?.combinada2,
      'Combinada 2 · Mejor Pago · 2 Jugadas',
      comb2Sub,
      0.25,
      0.5,
      `${deporte}.combinada2`,
      { forbiddenIds: comb2Forbidden },
    )

    return { dobleSegura, combinada1, combinada2 }
  }

  const mapSonadorArr = (arr, allowRepeatPartido, ticketLabel) => {
    const usedIds = new Set()
    return (Array.isArray(arr) ? arr : [])
      .filter((s) => isPickAllowed(s, usedIds, allowRepeatPartido, ticketLabel))
      .map((s) => {
        const m = byId.get(s.partidoId)
        return {
          partidoId: m.id,
          deporte: m.deporte === 'futbol' ? 'Fútbol' : m.deporte === 'nba' ? 'NBA' : 'Baseball',
          liga: m.liga,
          local: m.local,
          visitante: m.visitante,
          mercado: s.mercado || 'ML',
          probabilidad: Math.max(45, Math.min(92, Math.round(Number(s.probabilidad) || 60))),
        }
      })
  }

  const sonadorSels = mapSonadorArr(analysis.parleySonador?.selecciones, false, 'parleySonador')
  const sonadorCombinadoSels = mapSonadorArr(
    analysis.parleySonadorCombinado?.selecciones,
    true,
    'parleySonadorCombinado',
  )

  const sportsInSonador = new Set(sonadorSels.map((s) => s.deporte))
  const cintillo =
    sportsInSonador.size === 1 && sportsInSonador.has('Fútbol')
      ? 'FÚTBOL EUROPEO'
      : sportsInSonador.size === 1 && sportsInSonador.has('NBA')
        ? 'NBA'
        : 'COMBINADO MULTI-DEPORTE'

  const futbolTickets = sanitizeSportTickets(
    'futbol',
    analysis.futbol,
    'Máxima convergencia estadística · Sujeto a onces',
    'Selecciones sólidas complementarias',
    'Valor matemático controlado (+EV)',
    1.0,
    1.5,
  )
  const nbaTickets = sanitizeSportTickets(
    'nba',
    analysis.nba,
    'Sin equipos en ajuste por traspasos · Revisar parte 6:00 PM VET',
    'Protección 1ra Mitad y ritmo controlado',
    'Valor en splits y descanso',
    0.75,
    1.5,
  )

  return {
    futbol: {
      ...futbolTickets,
      trampa: futbolTrampa,
    },
    nba: {
      ...nbaTickets,
      trampa: nbaTrampa,
    },
    parleySonador: {
      cintillo,
      subtitulo: 'Correlación positiva, cero relleno · Tope estricto de banca',
      unidades: 0.25,
      selecciones: sonadorSels,
    },
    parleySonadorCombinado: {
      subtitulo: 'Alto riesgo: jugadas combinadas del mismo partido y más encuentros',
      unidades: 0.1,
      selecciones: sonadorCombinadoSels,
    },
  }
}

function buildLessonsBlock(calibracion) {
  const auditorias = Array.isArray(calibracion?.auditorias) ? calibracion.auditorias : []
  const ultimasAuditorias = auditorias.slice(0, 5).map((a) => ({
    fecha: a.fecha,
    dobleSegura: a.dobleSegura || '',
    combinada1: a.combinada1 || '',
    combinada2: a.combinada2 || '',
    sonador: a.sonador || '',
    ajuste: a.ajuste || '',
  }))

  const mercadosBajos = (Array.isArray(calibracion?.aciertoPorMercado) ? calibracion.aciertoPorMercado : [])
    .filter((m) => Number.isFinite(Number(m.acierto)) && Number(m.acierto) < 60)
    .map((m) => `${m.mercado || m.nombre || 'Mercado'}: ${m.acierto}%`)

  if (ultimasAuditorias.length === 0 && mercadosBajos.length === 0) return null
  return { ultimasAuditorias, mercadosBajos }
}

async function run() {
  const clock = getVenezuelaClock()
  let previousData = null
  try {
    const raw = await fs.readFile(OUTPUT_PATH, 'utf8')
    previousData = JSON.parse(raw)
  } catch {
    previousData = null
  }

  console.log(`📡 Descargando cartelera real gratuita para ${clock.fecha} (${clock.horaVet})...`)
  const cartelera = await fetchRealScoreboard(clock.fechaCompacta)
  const prePartidos = cartelera.filter((p) => p.estado === 'pre-partido')

  console.log(
    `   Encontrados ${cartelera.length} partidos reales (${prePartidos.length} pre-partido).`,
  )

  let calibracion = previousData?.calibracion || {
    aciertoPorMercado: [],
    radarDeportes: [],
    evolucionBankroll: [],
    auditorias: [],
  }

  // 1. Auditar jornadas anteriores SIEMPRE (incluso si hoy no hay partidos pre-partido)
  let historial = await loadHistorial()
  if (previousData?.jornada) {
    historial = registrarBoletosJornada(historial, previousData)
  }
  const auditRes = await auditarPendientes({
    historial,
    calibracion,
    feeds: FEEDS,
    fechaHoy: clock.fecha,
    apiKey: API_KEY,
    model: MODEL,
  })
  historial = auditRes.historial
  calibracion = auditRes.calibracion
  await saveHistorial(historial)

  if (prePartidos.length === 0) {
    const isNewDay = previousData?.jornada !== clock.fecha
    console.warn(
      isNewDay
        ? '⚠️ Nuevo día sin partidos pre-partido: se limpian los parleys del día anterior y se actualiza la auditoría.'
        : '⚠️ No hay partidos pre-partido para analizar; se actualiza solo la cartelera y la auditoría.',
    )
    const emptySport = (dobleU, dobleSingleU) => ({
      estadoAnalisis: 'sin-partidos',
      mensajePendiente: 'Sin partidos programados para la jornada de hoy. Los boletos anteriores están en Resultados y Auditoría.',
      dobleSegura: {
        titulo: 'Doble Segura · 2 Jugadas',
        subtitulo: 'Sin partidos programados hoy',
        unidades: dobleU,
        unidadesUnSoloDeporte: dobleSingleU,
        probConjunta: 0,
        selecciones: [],
      },
      combinada1: {
        titulo: 'Combinada 1 · La Más Segura · 3 Jugadas',
        subtitulo: 'Sin partidos programados hoy',
        unidades: 0.5,
        unidadesUnSoloDeporte: 1.0,
        probConjunta: 0,
        selecciones: [],
      },
      combinada2: {
        titulo: 'Combinada 2 · Mejor Pago · 2 Jugadas',
        subtitulo: 'Sin partidos programados hoy',
        unidades: 0.25,
        unidadesUnSoloDeporte: 0.5,
        probConjunta: 0,
        selecciones: [],
      },
      trampa: [],
    })
    const fallback = {
      ...(previousData || {}),
      actualizadoEn: clock.nowIso,
      jornada: clock.fecha,
      cicloActual: clock.ciclo,
      cartelera: cartelera.map(({ horaUtc, localRecord, visitanteRecord, ...rest }) => rest),
      calibracion,
      ...(isNewDay
        ? {
            futbol: emptySport(1.0, 1.5),
            nba: emptySport(0.75, 1.5),
            parleySonador: {
              cintillo: 'SIN JORNADA',
              subtitulo: 'Sin partidos programados hoy',
              unidades: 0.25,
              selecciones: [],
            },
            parleySonadorCombinado: {
              subtitulo: 'Sin partidos programados hoy',
              unidades: 0.1,
              selecciones: [],
            },
          }
        : {}),
    }
    await fs.writeFile(OUTPUT_PATH, JSON.stringify(fallback, null, 2) + '\n', 'utf8')
    return
  }

  console.log(`📊 Descargando stats, líneas DraftKings, B2B NBA, tabla, bajas y predictor ESPN para ${prePartidos.length} partidos...`)
  const yesterdayNbaTeams = await fetchYesterdayNbaTeams(clock.fecha)
  if (yesterdayNbaTeams.size > 0) {
    console.log(`   NBA B2B detectados (jugaron ayer): ${Array.from(yesterdayNbaTeams).join(', ')}`)
  }
  const enrichedMatches = await Promise.all(
    prePartidos.map(async (p) => {
      const extra = await fetchMatchSummaryContext(p, yesterdayNbaTeams)
      if (p.deporte === 'nba') {
        if (extra?.b2bLocal) p.b2bLocal = true
        if (extra?.b2bVisita) p.b2bVisita = true
      }
      if (extra?.lineaMercado?.detalle || extra?.lineaMercado?.overUnder) {
        p.linea = [
          extra.lineaMercado.detalle,
          extra.lineaMercado.overUnder ? `O/U ${extra.lineaMercado.overUnder}` : null,
        ]
          .filter(Boolean)
          .join(' · ')
      }
      return {
        id: p.id,
        deporte: p.deporte,
        region: p.region || (p.deporte === 'nba' ? 'nba' : 'europa'),
        liga: p.liga,
        horaVet: p.horaVet,
        esTempranoNba: p.deporte === 'nba' ? ((getVetHour(p.horaUtc) ?? 20) < 18) : false,
        local: p.local.nombre,
        visitante: p.visitante.nombre,
        recordLocal: p.localRecord,
        recordVisitante: p.visitanteRecord,
        ...(extra || {}),
      }
    }),
  )
  const enrichedById = new Map()
  const deterministicTrampas = new Map()
  const compactMatches = enrichedMatches.map((em) => {
    enrichedById.set(em.id, em)
    const preMatch = prePartidos.find((p) => p.id === em.id)
    const trampaMotivo = computeDeterministicTrampa(preMatch, em)
    if (trampaMotivo) {
      deterministicTrampas.set(em.id, trampaMotivo)
      console.log(`   [TRAMPA DETERMINÍSTICA] ${em.local} vs ${em.visitante}: ${trampaMotivo}`)
      return { ...em, trampaForzada: trampaMotivo }
    }
    return em
  })

  const leccionesPrevias = buildLessonsBlock(calibracion)
  const leccionesText = leccionesPrevias
    ? `\n\nleccionesPrevias (autocorrección desde auditorías anteriores — respétalas):\n${JSON.stringify(leccionesPrevias, null, 2)}`
    : ''

  const candidateModels = Array.from(
    new Set([MODEL, 'gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest']),
  )

  const sameDayAsPrevious = previousData?.jornada === clock.fecha
  const isNbaEveningWindow = sameDayAsPrevious && clock.horaNum >= 15 && clock.horaNum < 22
  const isBeforeEveningWindow = clock.horaNum >= 5 && clock.horaNum < 15
  const hasExistingMorningPicks =
    sameDayAsPrevious &&
    isBeforeEveningWindow &&
    (
      (previousData?.futbol?.dobleSegura?.selecciones?.length || 0) > 0 ||
      (previousData?.nba?.dobleSegura?.selecciones?.length || 0) > 0 ||
      (previousData?.nba?.combinada1?.selecciones?.length || 0) > 0 ||
      (previousData?.parleySonador?.selecciones?.length || 0) > 0
    )

  if (hasExistingMorningPicks) {
    console.log('🛡️ Ya existe una lectura matutina publicada para hoy; se actualiza solo la cartelera y la auditoría sin borrar jugadas ya emitidas.')
    const kept = {
      ...(previousData || {}),
      actualizadoEn: clock.nowIso,
      jornada: clock.fecha,
      cicloActual: clock.ciclo,
      cartelera: cartelera.map(({ horaUtc, localRecord, visitanteRecord, ...rest }) => rest),
      calibracion,
    }
    await fs.writeFile(OUTPUT_PATH, JSON.stringify(kept, null, 2) + '\n', 'utf8')
    return
  }

  const futbolMatches = compactMatches.filter((m) => m.deporte === 'futbol' && m.region === 'europa')
  const intlMatches = compactMatches.filter((m) => m.deporte === 'futbol' && (m.region === 'arabe' || m.region === 'america'))
  const nbaMatches = compactMatches.filter((m) => m.deporte === 'nba')
  const earlyNbaMatches = nbaMatches.filter((m) => m.esTempranoNba)
  const eveningNbaCount = nbaMatches.length - earlyNbaMatches.length
  const nbaToAnalyze = isBeforeEveningWindow ? earlyNbaMatches : nbaMatches

  let futbolParsed = null
  let nbaParsed = null
  let sonadorParsed = null
  let usedModelLabel = MODEL
  let nbaEstadoAnalisis = 'completo'
  let nbaMensajePendiente = null
  const notasDiagnostico = []

  // Motor independiente 1: FÚTBOL EUROPEO (se preserva intacto en la ventana vespertina NBA 6:00 PM VET)
  if (isNbaEveningWindow && previousData?.futbol) {
    console.log('⚽ [FÚTBOL] Ventana vespertina NBA (6:00 PM VET): se conserva el análisis matutino de Fútbol sin cambios.')
    futbolParsed = previousData.futbol
  } else if (futbolMatches.length > 0) {
    const futbolPrompt = `
Fecha actual VET: ${clock.fecha} · Hora: ${clock.horaVet}
Ciclo: ${clock.ciclo}${leccionesText}

Partidos REALES pre-partido de FÚTBOL EUROPEO:
${JSON.stringify(futbolMatches, null, 2)}

Devuelve exactamente:
{
  "notaOperativa": "1 frase táctica de la jornada europea",
  "dobleSegura": { "titulo": "Doble Segura · 2 Jugadas", "subtitulo": "...", "selecciones": [ { "partidoId": "...", "mercado": "...", "probabilidad": 72, "nota": "...", "riesgo": "...", "edge": "..." } ] },
  "combinada1": { "titulo": "Combinada 1 · La Más Segura", "subtitulo": "...", "selecciones": [ ... ] },
  "combinada2": { "titulo": "Combinada 2 · Mejor Pago", "subtitulo": "...", "selecciones": [ ... ] },
  "trampa": [ { "partidoId": "...", "motivo": "..." } ]
}
`.trim()
    const resFut = await callGeminiJson({
      systemInstruction: SYSTEM_FUTBOL,
      userPrompt: futbolPrompt,
      candidateModels,
      label: 'FÚTBOL',
    })
    futbolParsed = resFut.parsed
    usedModelLabel = resFut.usedModel
    if (futbolParsed.notaOperativa) notasDiagnostico.push(`Fútbol: ${futbolParsed.notaOperativa}`)
  } else {
    futbolParsed = { dobleSegura: { selecciones: [] }, combinada1: { selecciones: [] }, combinada2: { selecciones: [] }, trampa: [] }
  }

  // Motor independiente 1B: FÚTBOL INTERNACIONAL (Árabe + América) — aislado de Europa
  if (!isNbaEveningWindow && intlMatches.length > 0) {
    const intlPrompt = `
Fecha actual VET: ${clock.fecha} · Hora: ${clock.horaVet}
Ciclo: ${clock.ciclo}${leccionesText}

Partidos REALES pre-partido de LIGA ÁRABE y AMÉRICA:
${JSON.stringify(intlMatches, null, 2)}

Devuelve exactamente:
{
  "notaOperativa": "1 frase táctica breve",
  "dobleSegura": { "selecciones": [ { "partidoId": "...", "mercado": "...", "probabilidad": 70, "nota": "...", "riesgo": "...", "edge": "..." } ] },
  "combinada1": { "selecciones": [ ... ] },
  "combinada2": { "selecciones": [ ... ] },
  "trampa": [ { "partidoId": "...", "motivo": "..." } ]
}
`.trim()
    try {
      const resIntl = await callGeminiJson({
        systemInstruction: SYSTEM_INTERNACIONAL,
        userPrompt: intlPrompt,
        candidateModels,
        label: 'INTERNACIONAL',
      })
      const ip = resIntl.parsed || {}
      futbolParsed = {
        ...futbolParsed,
        dobleSegura: {
          ...futbolParsed.dobleSegura,
          selecciones: [...(futbolParsed.dobleSegura?.selecciones || []), ...(ip.dobleSegura?.selecciones || [])],
        },
        combinada1: {
          ...futbolParsed.combinada1,
          selecciones: [...(futbolParsed.combinada1?.selecciones || []), ...(ip.combinada1?.selecciones || [])],
        },
        combinada2: {
          ...futbolParsed.combinada2,
          selecciones: [...(futbolParsed.combinada2?.selecciones || []), ...(ip.combinada2?.selecciones || [])],
        },
        trampa: [...(futbolParsed.trampa || []), ...(ip.trampa || [])],
      }
      if (ip.notaOperativa) notasDiagnostico.push(`Árabe/América: ${ip.notaOperativa}`)
    } catch (err) {
      console.warn(`⚠️ [INTERNACIONAL] Omitido por error (${err.message}); Europa y NBA no se ven afectados.`)
    }
  }

  // Motor independiente 2: NBA
  // Antes de las 6:00 PM VET solo analiza juegos tempranos (< 6:00 PM) para evitar ruido de bajas no confirmadas
  if (isBeforeEveningWindow && nbaMatches.length > 0 && earlyNbaMatches.length === 0) {
    console.log('🏀 [NBA] Sin juegos antes de las 6:00 PM VET: análisis diferido al ciclo de las 6:00 PM VET (evita ruido).')
    nbaEstadoAnalisis = 'pendiente-6pm'
    nbaMensajePendiente = 'Análisis NBA programado para las 6:00 PM VET (esperando parte médico oficial y descansos B2B para evitar ruido).'
    nbaParsed = { dobleSegura: { selecciones: [] }, combinada1: { selecciones: [] }, combinada2: { selecciones: [] }, trampa: [] }
  } else if (nbaToAnalyze.length > 0) {
    if (isBeforeEveningWindow && eveningNbaCount > 0) {
      nbaEstadoAnalisis = 'parcial-temprano'
      nbaMensajePendiente = `Mostrando solo juegos NBA antes de las 6:00 PM VET. Los ${eveningNbaCount} nocturnos se analizan a las 6:00 PM VET.`
    }
    const nbaPrompt = `
Fecha actual VET: ${clock.fecha} · Hora: ${clock.horaVet}
Ciclo: ${clock.ciclo}${leccionesText}

Partidos REALES pre-partido de NBA (con B2B, bajas, líneas ML/spread/O/U y métricas completas):
${JSON.stringify(nbaToAnalyze, null, 2)}

Devuelve exactamente:
{
  "notaOperativa": "1 frase táctica de la jornada NBA",
  "dobleSegura": { "titulo": "Doble Segura · 2 Jugadas", "subtitulo": "...", "selecciones": [ { "partidoId": "...", "mercado": "...", "probabilidad": 72, "nota": "...", "riesgo": "...", "edge": "..." } ] },
  "combinada1": { "titulo": "Combinada 1 · La Más Segura", "subtitulo": "...", "selecciones": [ ... ] },
  "combinada2": { "titulo": "Combinada 2 · Mejor Pago", "subtitulo": "...", "selecciones": [ ... ] },
  "trampa": [ { "partidoId": "...", "motivo": "..." } ]
}
`.trim()
    const resNba = await callGeminiJson({
      systemInstruction: SYSTEM_NBA,
      userPrompt: nbaPrompt,
      candidateModels,
      label: 'NBA',
    })
    nbaParsed = resNba.parsed
    usedModelLabel = resNba.usedModel
    if (nbaParsed.notaOperativa) notasDiagnostico.push(`NBA: ${nbaParsed.notaOperativa}`)
  } else {
    nbaParsed = { dobleSegura: { selecciones: [] }, combinada1: { selecciones: [] }, combinada2: { selecciones: [] }, trampa: [] }
  }

  // Identificar partidos limpios (excluyendo trampas determinísticas, NBA aún pendiente y trampas marcadas por cada motor)
  const blockedIds = new Set(deterministicTrampas.keys())
  ;(futbolParsed?.trampa || []).forEach((t) => t?.partidoId && blockedIds.add(t.partidoId))
  ;(nbaParsed?.trampa || []).forEach((t) => t?.partidoId && blockedIds.add(t.partidoId))
  const analyzedNbaIds = new Set(nbaToAnalyze.map((m) => m.id))
  const cleanForSonador = compactMatches.filter((m) => {
    if (blockedIds.has(m.id)) return false
    if (m.deporte === 'nba' && !analyzedNbaIds.has(m.id)) return false
    return true
  })

  // Motor 3: Parley Soñador y SGP (solo sobre partidos YA aprobados por los dos motores)
  if (cleanForSonador.length >= 2) {
    const sonadorPrompt = `
Fecha actual VET: ${clock.fecha} · Hora: ${clock.horaVet}
Partidos LIMPIOS aprobados (sin trampas) de hoy:
${JSON.stringify(cleanForSonador, null, 2)}

Devuelve exactamente:
{
  "parleySonador": { "selecciones": [ { "partidoId": "...", "mercado": "...", "probabilidad": 70 } ] },
  "parleySonadorCombinado": { "selecciones": [ { "partidoId": "...", "mercado": "...", "probabilidad": 65 } ] }
}
`.trim()
    const resSon = await callGeminiJson({
      systemInstruction: SYSTEM_SONADOR,
      userPrompt: sonadorPrompt,
      candidateModels,
      label: 'SOÑADOR',
    })
    sonadorParsed = resSon.parsed
  } else {
    sonadorParsed = { parleySonador: { selecciones: [] }, parleySonadorCombinado: { selecciones: [] } }
  }

  const combinedParsed = {
    futbol: futbolParsed,
    nba: nbaParsed,
    parleySonador: sonadorParsed.parleySonador,
    parleySonadorCombinado: sonadorParsed.parleySonadorCombinado,
  }
  const sanitized = sanitizeOutput(combinedParsed, cartelera, enrichedById, deterministicTrampas)

  const finalFutbol = isNbaEveningWindow && previousData?.futbol ? previousData.futbol : sanitized.futbol

  const finalData = {
    actualizadoEn: clock.nowIso,
    jornada: clock.fecha,
    cicloActual: clock.ciclo,
    modoExposicion: 'dividida',
    notaOperativa:
      notasDiagnostico.join(' · ') ||
      `Motores independientes (Fútbol + NBA) con datos reales de ESPN y ${usedModelLabel}.`,
    cartelera: cartelera.map(({ horaUtc, localRecord, visitanteRecord, ...rest }) => rest),
    futbol: finalFutbol,
    nba: {
      ...sanitized.nba,
      estadoAnalisis: nbaEstadoAnalisis,
      ...(nbaMensajePendiente ? { mensajePendiente: nbaMensajePendiente } : {}),
    },
    parleySonador: sanitized.parleySonador,
    parleySonadorCombinado: sanitized.parleySonadorCombinado,
    calibracion,
  }

  // 2. Guardar los boletos emitidos hoy para poder auditarlos mañana
  historial = registrarBoletosJornada(historial, finalData)
  await saveHistorial(historial)

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true })
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(finalData, null, 2) + '\n', 'utf8')
  console.log(
    `✅ Actualizado ${OUTPUT_PATH} · Cartelera: ${finalData.cartelera.length} · Soñador: ${finalData.parleySonador.selecciones.length} selecciones · Auditorías nuevas: ${auditRes.auditadas}.`,
  )
}

run().catch((err) => {
  console.error('❌ Error al actualizar la jornada:', err.message)
  process.exit(1)
})
