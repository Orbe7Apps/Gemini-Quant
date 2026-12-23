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
  { deporte: 'futbol', sport: 'soccer', slug: 'por.1', liga: 'Primeira Liga', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/por.1/scoreboard' },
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
  else if (hora >= 22 || hora < 4) ciclo = 'Auditoría post-jornada y calibración (11:30 PM VET)'

  return {
    nowIso: now.toISOString(),
    fecha: `${parts.year}-${parts.month}-${parts.day}`,
    fechaCompacta: `${parts.year}${parts.month}${parts.day}`,
    horaVet: `${parts.hour}:${parts.minute} VET`,
    ciclo,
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
  return {
    nombre: t.shortDisplayName || t.displayName || 'Equipo',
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

const SYSTEM_INSTRUCTION = `
Eres Apex Quant, un analista cuantitativo deportivo profesional, escéptico y riguroso.
Tu trabajo NO es vender picks seguros ni sonar optimista: tu trabajo es encontrar ventaja estadística REAL, auditar riesgos y descartar trampas del mercado.

Recibirás la cartelera REAL del día (Fútbol exclusivamente europeo y NBA) con récords, splits local/visita, posición en tabla, forma reciente, últimos 5 juegos (incluyendo competición y días transcurridos), señal de "rotacion" (tipo de competición, días de descanso y riesgo de rotación), estadísticas de temporada, líderes clave, líneas de referencia ("lineaMercado": spread/overUnder/cuotas), bandera exacta B2B (NBA), bajas/lesiones reportadas y proyección pre-partido de ESPN.

Responde EXCLUSIVAMENTE con un objeto JSON válido (sin markdown ni texto extra), aplicando el Manual Maestro:

1. SOLO usa partidos con "estado": "pre-partido" y cuyo "id" exista en la lista recibida.
2. En CADA selección de Doble Segura, Combinada 1 y Combinada 2 incluye:
   - "nota": tesis estadística concisa (2 frases) con al menos 2–3 datos REALES recibidos (splits, goles/pts por juego, tabla, últimos 5, bajas de figuras, B2B).
   - "riesgo": contra-análisis CRÍTICO real (1–2 frases) explicando exactamente QUÉ puede hacer fallar esta jugada (ej. varianza exterior, desgaste B2B, bloque bajo, muestra corta, falta de un creador o dependencia de un solo jugador).
   - "edge": lectura crítica frente a la línea de referencia ("lineaMercado": spread/total/cuota) o por qué la línea seleccionada es superior al hándicap tradicional (ej. por qué 1H/1X/X2 reduce riesgo).
3. Checklist Anti-Escudo obligatorio:
   - Veto al -1.5 en fútbol: prefiere "Gana + Más de 1.5 goles", "1X", "X2", "DNB", "Más de 1.5 goles" o "BTTS" (solo si ambos cuentan con sus referentes ofensivos).
   - Local cubriendo empate = "1X". Visitante cubriendo empate = "X2" o "DNB".
   - PISO MÍNIMO DE VALOR (veto a cuotas basura): PROHIBIDO recomendar "1X", "X2" o "ML" cuando un equipo sea mega-favorito (cuota más fuerte que -350 / decimal < 1.29 / prob. implícita > 78%, revisando "lineaMercado"). En esos casos busca valor real en "Gana + Más de 1.5 goles", "Gana + Más de 2.5 goles", "Más de 2.5 goles", "1H (1ra Mitad)" o "Hándicap -1.0"; si ninguna alternativa aporta valor razonable, descarta el partido en lugar de meter relleno.
   - Árbol de decisión obligatorio de mercado en NBA (PROHIBIDO dar solo hándicaps/spreads por inercia; elige el mercado más seguro y rentable según "lineaMercado"):
     * "ML" (Moneyline): PRIORIZAR cuando el favorito tenga spread moderado (-1.5 a -6.0) y cuota ML >= -350 (ej. -160 a -240). Es más seguro ganar por 1 pt y además se beneficia del Pago Anticipado (+20 pts arriba).
     * "1H" (1ra Mitad): PRIORIZAR cuando |spread| >= 8.5 o exista riesgo de garbage time / desgaste B2B en el 4.º cuarto. Evita exigir spreads completos altos como -9.5 o -11.5.
     * "Totales (Más de / Menos de)": EVALUAR SIEMPRE comparando el promedio real combinado ("avgPoints" + "avgPointsAgainst") contra el "overUnder" oficial (respetando el tope ±4.5 pts) y considerando "turnovers", "totalRebounds", "threePointFieldGoalPct" y ritmo/B2B.
     * "Spread completo": usar SOLO si la ventaja estadística, descanso y bajas superan claramente la línea (y nunca como única opción repetida en todos los boletos).
     * En NBA, diversifica mercados cuando haya oportunidad real (ML + 1H + Totales + Spread corto) en lugar de encerrarte en un solo tipo de apuesta.
   - Penaliza equipos NBA en "B2B" (especialmente visitantes) y revisa siempre las bajas de líderes clave antes de fijar probabilidad.
   - Rotación estimada por competición y calendario: NO esperes ni finjas onces oficiales. Usa el bloque "rotacion" y las competiciones de "ultimos5" para estimar desgaste y cambios: en copas nacionales ("copa") o equipos con <=3 días de descanso / doble competición, asume posible equipo mixto o rotación (baja confianza, protege la línea o márcalo en "trampa"). En NBA, si hay B2B o 3+ juegos en 4 días, asume posible restricción/descanso de titulares y menciónalo como estimación en "riesgo".
   - Sé duro con las probabilidades: NO infles números. Si hay incertidumbre real, bájalos (ej. 58–72% en lugar de 85%).
   - Marca en "trampa" los partidos con doble B2B, bajas de estrellas decisivas, alta paridad táctica o racha engañosa, y explica el riesgo exacto en "motivo".
4. Coherencia absoluta: ningún partido marcado en "trampa" puede aparecer en Doble Segura, Combinada 1, Combinada 2 ni Parley Soñador.
5. Incluye en la raíz "notaOperativa": un diagnóstico táctico crítico (1–2 frases) de la jornada de hoy (qué factor domina el día: ej. volumen de B2B, bajas clave o paridad en fútbol).
6. No inventes partidos, estadísticas, lesiones ni horarios.
   - PROHIBIDO mezclar nombres o estadísticas de otros partidos dentro de "nota", "riesgo" o "edge". Cada selección debe citar exclusivamente los datos del "partidoId" al que pertenece.
   - PROHIBIDO recomendar líneas alternativas NBA de totales (Más de / Menos de) separadas más de 4.5 puntos del "overUnder" real de "lineaMercado".
   - Regla híbrida de no repetición (protección de banca):
     * En jornadas con 5+ partidos limpios en un deporte, NO repitas ningún "partidoId" entre Doble Segura, Combinada 1 y Combinada 2.
     * En jornadas cortas (<5 partidos limpios), "combinada1" puede reutilizar COMO MÁXIMO 1 partido base de "dobleSegura".
     * "combinada2" (Mejor Pago) NUNCA repite ningún partido de "dobleSegura".
     * Solo "parleySonadorCombinado" (SGP) puede repetir partidos libremente.
   - Si tras aplicar los filtros quedan menos de 2 partidos limpios en un deporte, devuelve menos selecciones (o lista vacía) sin inventar ni rellenar con partidos "trampa" o duplicados.
   - Cualquier partido que ya venga con "trampaForzada" en los datos de entrada está BLOQUEADO como "trampa" por código y NO puede usarse en ningún boleto.
7. Autocorrección con historial ("leccionesPrevias", si viene incluido):
   - Lee cada "ajuste" de las últimas auditorías y evita repetir exactamente los errores que ya hicieron fallar boletos recientes.
   - Si "mercadosBajos" lista mercados con <60% de acierto histórico, sé más exigente: exige mejor respaldo estadístico, baja la probabilidad asignada o elige una línea más protegida (ej. 1X/X2/DNB/1H).
`.trim()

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
          deporte: m.deporte === 'futbol' ? 'Fútbol' : m.deporte === 'nba' ? 'NBA' : 'LVBP',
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

  if (prePartidos.length === 0) {
    console.warn('⚠️ No hay partidos pre-partido para analizar; se actualiza solo la cartelera.')
    const fallback = {
      ...(previousData || {}),
      actualizadoEn: clock.nowIso,
      jornada: clock.fecha,
      cicloActual: clock.ciclo,
      cartelera: cartelera.map(({ horaUtc, localRecord, visitanteRecord, ...rest }) => rest),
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
        liga: p.liga,
        horaVet: p.horaVet,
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

  let calibracion = previousData?.calibracion || {
    aciertoPorMercado: [],
    radarDeportes: [],
    evolucionBankroll: [],
    auditorias: [],
  }

  // 1. Auditar jornadas anteriores ANTES de analizar hoy para que Gemini aprenda de sus fallos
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

  const leccionesPrevias = buildLessonsBlock(calibracion)
  const leccionesText = leccionesPrevias
    ? `\n\nleccionesPrevias (autocorrección desde auditorías anteriores — respétalas):\n${JSON.stringify(leccionesPrevias, null, 2)}`
    : ''

  const userPrompt = `
Fecha actual VET: ${clock.fecha} · Hora: ${clock.horaVet}
Ciclo: ${clock.ciclo}${leccionesText}

Aquí tienes los partidos REALES pre-partido de hoy (Fútbol Europeo y NBA):
${JSON.stringify(compactMatches, null, 2)}

Devuelve un JSON con exactamente esta estructura:
{
  "futbol": {
    "dobleSegura": { "titulo": "Doble Segura · 2 Jugadas", "subtitulo": "...", "selecciones": [ { "partidoId": "...", "mercado": "...", "probabilidad": 72, "nota": "tesis con 2-3 datos reales", "riesgo": "contra-análisis crítico: qué puede fallar", "edge": "lectura vs spread/total/cuota" } ] },
    "combinada1": { "titulo": "Combinada 1 · La Más Segura", "subtitulo": "...", "selecciones": [ ... ] },
    "combinada2": { "titulo": "Combinada 2 · Mejor Pago", "subtitulo": "...", "selecciones": [ ... ] },
    "trampa": [ { "partidoId": "...", "motivo": "..." } ]
  },
  "nba": {
    "dobleSegura": { "titulo": "Doble Segura · 2 Jugadas", "subtitulo": "...", "selecciones": [ ... ] },
    "combinada1": { "titulo": "Combinada 1 · La Más Segura", "subtitulo": "...", "selecciones": [ ... ] },
    "combinada2": { "titulo": "Combinada 2 · Mejor Pago", "subtitulo": "...", "selecciones": [ ... ] },
    "trampa": [ { "partidoId": "...", "motivo": "..." } ]
  },
  "parleySonador": {
    "selecciones": [ { "partidoId": "...", "mercado": "...", "probabilidad": 72 } ]
  },
  "parleySonadorCombinado": {
    "selecciones": [ { "partidoId": "...", "mercado": "...", "probabilidad": 65 } ]
  }
}

Reglas:
- Si un deporte no tiene suficientes partidos pre-partido, arma las selecciones posibles sin inventar IDs.
- El Parley Soñador debe tener entre 5 y 7 selecciones limpias (sin ningún partido de "trampa", 1 jugada por partido).
- El Parley Soñador Combinado ("parleySonadorCombinado") es un boleto aparte de ALTO RIESGO: incluye 6 a 10 selecciones sin ningún partido de "trampa", permitiendo 2+ jugadas correlacionadas dentro del MISMO partido (ej. ganador/1X + más de 1.5 goles o hándicap + total). Equilibra selecciones de Fútbol Europeo y NBA (si ambos tienen partidos pre-partido limpios) para que el filtro por deporte funcione bien, respetando también el piso mínimo de valor (-350).
- Probabilidades realistas entre 45 y 88.
`.trim()

  const candidateModels = Array.from(
    new Set([MODEL, 'gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest']),
  )

  let res = null
  let usedModel = MODEL
  for (const candidate of candidateModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidate)}:generateContent?key=${encodeURIComponent(API_KEY)}`
    console.log(`🧠 Analizando con Gemini (${candidate}, temp=0, sin googleSearch, 100% gratis)...`)
    for (let attempt = 1; attempt <= 2; attempt++) {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0,
            responseMimeType: 'application/json',
          },
        }),
      })
      if (res.ok) {
        usedModel = candidate
        break
      }
      if (res.status !== 503 && res.status !== 500) break
      console.warn(`   ${candidate} devolvió HTTP ${res.status} (intento ${attempt}/2). Reintentando en 2s...`)
      await new Promise((r) => setTimeout(r, 2000))
    }
    if (res?.ok) break
  }

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Error API Gemini (${res.status}): ${errText}`)
  }

  const payload = await res.json()
  const text = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || ''
  if (!text) throw new Error('Gemini devolvió una respuesta vacía.')

  const parsed = extractJson(text)
  const sanitized = sanitizeOutput(parsed, cartelera, enrichedById, deterministicTrampas)

  const finalData = {
    actualizadoEn: clock.nowIso,
    jornada: clock.fecha,
    cicloActual: clock.ciclo,
    modoExposicion: 'dividida',
    notaOperativa: parsed.notaOperativa || `Cartelera real obtenida de ESPN (sin API key) y analizada con ${usedModel} bajo el Manual Maestro.`,
    cartelera: cartelera.map(({ horaUtc, localRecord, visitanteRecord, ...rest }) => rest),
    futbol: sanitized.futbol,
    nba: sanitized.nba,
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
