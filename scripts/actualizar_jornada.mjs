import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { loadHistorial, saveHistorial, registrarBoletosJornada, auditarPendientes } from './auditar_jornada.mjs'

const API_KEY = process.env.GEMINI_API_KEY
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
const OUTPUT_PATH = path.resolve(process.cwd(), 'public/data/jornada.json')

if (!API_KEY) {
  console.error('❌ Falta GEMINI_API_KEY en el entorno.')
  process.exit(1)
}

const FEEDS = [
  { deporte: 'futbol', sport: 'soccer', slug: 'eng.1', liga: 'Premier League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'esp.1', liga: 'LaLiga', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ita.1', liga: 'Serie A', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'ger.1', liga: 'Bundesliga', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'fra.1', liga: 'Ligue 1', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'por.1', liga: 'Primeira Liga', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/por.1/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'uefa.champions', liga: 'Champions League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'uefa.europa', liga: 'Europa League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'uefa.europa.conf', liga: 'Conference League', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa.conf/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'eng.fa', liga: 'FA Cup', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.fa/scoreboard' },
  { deporte: 'futbol', sport: 'soccer', slug: 'esp.copa_del_rey', liga: 'Copa del Rey', url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.copa_del_rey/scoreboard' },
  { deporte: 'nba', sport: 'basketball', slug: 'nba', liga: 'NBA', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard' },
]

function getVenezuelaClock() {
  const now = new Date()
  const parts = Object.fromEntries(new Intl.DateTimeFormat('es-VE', { timeZone: 'America/Caracas', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(now).map((p) => [p.type, p.value]))
  const hora = Number(parts.hour)
  let ciclo = 'Estudio inicial (6:00 AM VET)'
  if (hora >= 9 && hora < 14) ciclo = 'Validación de onces Fútbol Europeo (10:00 AM VET)'
  else if (hora >= 14 && hora < 20) ciclo = 'Parte médico vespertino NBA (4:30 PM VET)'
  else if (hora >= 20 || hora < 4) ciclo = 'Auditoría post-jornada y calibración (9:00 PM VET)'
  return { nowIso: now.toISOString(), fecha: `${parts.year}-${parts.month}-${parts.day}`, fechaCompacta: `${parts.year}${parts.month}${parts.day}`, horaVet: `${parts.hour}:${parts.minute} VET`, ciclo }
}

function formatVetTime(isoDate) {
  try { return `${new Date(isoDate).toLocaleTimeString('en-US', { timeZone: 'America/Caracas', hour: 'numeric', minute: '2-digit', hour12: true })} VET` } catch { return 'Por confirmar VET' }
}

const hexColor = (raw, fb) => (raw && /^[0-9a-fA-F]{6}$/.test(String(raw).replace(/^#/, '').trim()) ? `#${String(raw).replace(/^#/, '').trim().toUpperCase()}` : fb)
const mapTeam = (comp) => { const t = comp?.team || {}; return { nombre: t.shortDisplayName || t.displayName || 'Equipo', corto: (t.abbreviation || t.shortDisplayName?.slice(0, 3) || 'EQ').toUpperCase().slice(0, 3), color: hexColor(t.color, '#1E293B'), secundario: hexColor(t.alternateColor, '#FFFFFF'), logo: t.logo || t.logos?.[0]?.href || '', record: comp?.records?.[0]?.summary || '' } }

async function fetchRealScoreboard(fechaCompacta) {
  const results = await Promise.all(FEEDS.map(async (feed) => {
    try {
      const res = await fetch(`${feed.url}?dates=${fechaCompacta}`, { headers: { 'User-Agent': 'GeminiQuant/1.0' } })
      if (!res.ok) return []
      const json = await res.json()
      return (Array.isArray(json.events) ? json.events : []).map((ev) => {
        const comp = ev.competitions?.[0]
        if (!comp?.competitors || comp.competitors.length < 2) return null
        const home = comp.competitors.find((c) => c.homeAway === 'home') || comp.competitors[0]
        const away = comp.competitors.find((c) => c.homeAway === 'away') || comp.competitors[1]
        const state = ev.status?.type?.state || 'pre'
        const local = mapTeam(home); const visitante = mapTeam(away)
        const estado = state === 'pre' ? 'pre-partido' : state === 'in' ? 'en-curso' : 'finalizado'
        const estadoTexto = state === 'pre' ? (feed.deporte === 'futbol' ? 'Pre-partido · Sujeto a onces' : 'Pre-partido · Revisar parte médico') : state === 'in' ? 'En curso · Bloqueado pre-partido' : 'Finalizado · Bloqueado pre-partido'
        const contexto = [comp.venue?.fullName || '', local.record || visitante.record ? `Récord ${local.record || '—'} vs ${visitante.record || '—'}` : '', state !== 'pre' && home.score !== undefined && away.score !== undefined ? `Marcador: ${home.score}-${away.score}` : ''].filter(Boolean).join(' · ')
        return { id: `${feed.deporte}-${ev.id}`, deporte: feed.deporte, liga: feed.liga, horaUtc: ev.date, horaVet: formatVetTime(ev.date), estado, estadoTexto, local, visitante, localRecord: local.record, visitanteRecord: visitante.record, contexto: contexto || `${feed.liga} · Partido oficial`, filtro: state === 'pre' ? 'aprobado' : 'bloqueado' }
      }).filter(Boolean)
    } catch { return [] }
  }))
  return results.flat().sort((a, b) => new Date(a.horaUtc).getTime() - new Date(b.horaUtc).getTime())
}

async function fetchYesterdayNbaTeams(fechaIso) {
  try {
    const d = new Date(`${fechaIso}T12:00:00-04:00`); d.setDate(d.getDate() - 1)
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
    const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=${ymd}`, { headers: { 'User-Agent': 'GeminiQuant/1.0' } })
    if (!res.ok) return new Set()
    const j = await res.json(); const played = new Set()
    for (const ev of j.events || []) for (const c of ev.competitions?.[0]?.competitors || []) if (c.team?.abbreviation) played.add(c.team.abbreviation.toUpperCase())
    return played
  } catch { return new Set() }
}

function extractStandingSummary(standings, teamId, corto) {
  for (const g of standings?.groups || []) {
    const entries = g.standings?.entries || []
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i]
      if ((teamId && e.team?.id === teamId) || (corto && e.team?.abbreviation?.toUpperCase() === corto.toUpperCase())) {
        return { posicion: (e.stats || []).find((s) => s.name === 'rank' || s.name === 'playoffSeed')?.displayValue || String(i + 1), grupo: g.header || g.name || '', puntos: (e.stats || []).find((s) => s.name === 'points')?.displayValue || null }
      }
    }
  }
  return null
}

async function fetchMatchSummaryContext(match, yesterdayNbaTeams) {
  const feed = FEEDS.find((f) => f.liga === match.liga && f.deporte === match.deporte)
  const eventId = String(match.id).split('-').pop()
  if (!feed || !/^\d+$/.test(eventId)) return null
  try {
    const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${feed.sport}/${feed.slug}/summary?event=${eventId}`, { headers: { 'User-Agent': 'GeminiQuant/1.0' } })
    if (!res.ok) return null
    const j = await res.json()
    const hc = j.header?.competitions?.[0]?.competitors || []
    const homeH = hc.find((c) => c.homeAway === 'home') || hc[0]; const awayH = hc.find((c) => c.homeAway === 'away') || hc[1]
    const bt = j.boxscore?.teams || []
    const wanted = match.deporte === 'futbol' ? ['totalGoals', 'goalsConceded', 'goalDifference', 'goalAssists'] : ['streak', 'Last Ten Games', 'avgPoints', 'avgPointsAgainst', 'fieldGoalPct', 'threePointFieldGoalPct']
    const pickStats = (h, corto) => { const b = bt.find((x) => (h?.id && x.team?.id === h.id) || (corto && x.team?.abbreviation?.toUpperCase() === corto.toUpperCase())); const o = {}; (b?.statistics || []).forEach((s) => { if (wanted.includes(s.name)) o[s.name] = s.displayValue }); return o }
    const predictor = j.predictor?.homeTeam?.gameProjection ? { localPct: Number(j.predictor.homeTeam.gameProjection), visitaPct: Number(j.predictor.awayTeam?.gameProjection ?? 100 - Number(j.predictor.homeTeam.gameProjection)) } : null
    const bajas = (j.injuries || []).map((g) => ({ equipo: g.team?.shortDisplayName || g.team?.displayName || 'Equipo', jugadores: (g.injuries || []).slice(0, 4).map((it) => `${it.athlete?.displayName || 'Jugador'} (${it.status || 'Duda'})`) })).filter((g) => g.jugadores.length > 0)
    const ultimos5 = (j.lastFiveGames || []).map((e) => ({ equipo: e.team?.shortDisplayName || e.team?.displayName || 'Equipo', juegos: (e.events || []).slice(0, 5).map((ev) => `${ev.gameResult || '?'}:${ev.score || ''}`) })).filter((g) => g.juegos.length > 0)
    const pc = j.pickcenter?.[0] || null
    const lineaMercado = pc ? { proveedor: pc.provider?.name || 'Referencia', detalle: pc.details || null, spread: pc.spread ?? null, overUnder: pc.overUnder ?? null, overOdds: pc.overOdds ?? null, underOdds: pc.underOdds ?? null } : null
    const splitsLocal = (homeH?.record || []).map((r) => `${r.type || 'gen'}:${r.summary}`).filter(Boolean)
    const splitsVisita = (awayH?.record || []).map((r) => `${r.type || 'gen'}:${r.summary}`).filter(Boolean)
    const lideres = (j.leaders || []).map((g) => ({ equipo: g.team?.shortDisplayName || g.team?.displayName || 'Equipo', top: (g.leaders || []).slice(0, 2).map((cat) => { const top = cat.leaders?.[0]; return `${cat.displayName || cat.name}: ${top?.athlete?.shortName || top?.athlete?.displayName || '—'} (${top?.displayValue || ''})` }) })).filter((g) => g.top.length > 0)
    return {
      formaLocal: homeH?.form || null, formaVisita: awayH?.form || null, splitsLocal, splitsVisita, predictor, lineaMercado,
      b2bLocal: match.deporte === 'nba' ? Boolean(yesterdayNbaTeams?.has(match.local.corto.toUpperCase())) : undefined,
      b2bVisita: match.deporte === 'nba' ? Boolean(yesterdayNbaTeams?.has(match.visitante.corto.toUpperCase())) : undefined,
      tablaLocal: extractStandingSummary(j.standings, homeH?.id, match.local.corto), tablaVisita: extractStandingSummary(j.standings, awayH?.id, match.visitante.corto),
      statsLocal: pickStats(homeH, match.local.corto), statsVisita: pickStats(awayH, match.visitante.corto), lideres, bajas, ultimos5,
    }
  } catch { return null }
}

const SYSTEM_INSTRUCTION = `
Eres Gemini Quant, un analista cuantitativo deportivo profesional, escéptico y riguroso.
Tu trabajo NO es vender picks seguros ni sonar optimista: tu trabajo es encontrar ventaja estadística REAL, auditar riesgos y descartar trampas del mercado.

Recibirás la cartelera REAL del día (Fútbol exclusivamente europeo y NBA) con récords, splits local/visita, posición en tabla, forma reciente, últimos 5 juegos, estadísticas de temporada, líderes clave, líneas de referencia ("lineaMercado": spread/overUnder/cuotas), bandera exacta B2B (NBA), bajas/lesiones reportadas y proyección pre-partido de ESPN.

Responde EXCLUSIVAMENTE con un objeto JSON válido (sin markdown ni texto extra), aplicando el Manual Maestro:

1. SOLO usa partidos con "estado": "pre-partido" y cuyo "id" exista en la lista recibida.
2. En CADA selección de Doble Segura, Combinada 1 y Combinada 2 incluye:
   - "nota": tesis estadística concisa (2 frases) con al menos 2–3 datos REALES recibidos (splits, goles/pts por juego, tabla, últimos 5, bajas de figuras, B2B).
   - "riesgo": contra-análisis CRÍTICO real (1–2 frases) explicando exactamente QUÉ puede hacer fallar esta jugada (ej. varianza exterior, desgaste B2B, bloque bajo, muestra corta, falta de un creador o dependencia de un solo jugador).
   - "edge": lectura crítica frente a la línea de referencia ("lineaMercado": spread/total/cuota) o por qué la línea seleccionada es superior al hándicap tradicional.
3. Checklist Anti-Escudo obligatorio:
   - Veto al -1.5 en fútbol: prefiere "Gana + Más de 1.5 goles", "1X", "X2", "DNB", "Más de 1.5 goles" o "BTTS".
   - Local cubriendo empate = "1X". Visitante cubriendo empate = "X2" o "DNB".
   - En NBA, si |spread| > 9.5 o hay riesgo de garbage time / desgaste B2B, prioriza líneas "1H" (1ra Mitad).
   - Penaliza equipos NBA en "B2B" (especialmente visitantes) y revisa siempre las bajas de líderes clave.
   - Sé duro con las probabilidades: NO infles números (si hay incertidumbre, usa 58–72% en lugar de 85%).
   - Marca en "trampa" los partidos con doble B2B, bajas de estrellas decisivas, alta paridad táctica o racha engañosa.
4. Coherencia absoluta: ningún partido marcado en "trampa" puede aparecer en Doble Segura, Combinada 1, Combinada 2 ni Parley Soñador.
5. Incluye en la raíz "notaOperativa": un diagnóstico táctico crítico (1–2 frases) de la jornada de hoy.
6. No inventes partidos, estadísticas, lesiones ni horarios.
`.trim()

function extractJson(text) {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim()
  const f = cleaned.indexOf('{'); const l = cleaned.lastIndexOf('}')
  if (f === -1 || l === -1) throw new Error('Sin JSON válido.')
  return JSON.parse(cleaned.slice(f, l + 1))
}

const calcJointProb = (sels) => (!Array.isArray(sels) || !sels.length ? 0 : Number((sels.reduce((a, s) => a * ((Number(s.probabilidad) || 50) / 100), 1) * 100).toFixed(1)))

function sanitizeOutput(analysis, cartelera) {
  const byId = new Map(cartelera.map((m) => [m.id, m]))
  const preIds = new Set(cartelera.filter((m) => m.estado === 'pre-partido').map((m) => m.id))
  const sanT = (arr) => (Array.isArray(arr) ? arr : []).filter((t) => byId.has(t.partidoId)).map((t) => { const m = byId.get(t.partidoId); m.filtro = 'trampa'; return { partidoId: m.id, liga: m.liga, local: m.local, visitante: m.visitante, motivo: t.motivo || 'Alto ruido/paridad.' } })
  const futbolTrampa = sanT(analysis.futbol?.trampa); const nbaTrampa = sanT(analysis.nba?.trampa)
  const trampaIds = new Set([...futbolTrampa, ...nbaTrampa].map((t) => t.partidoId))
  const sanTk = (tk, title, sub, uDiv, uUni) => {
    const selecciones = (Array.isArray(tk?.selecciones) ? tk.selecciones : []).filter((s) => preIds.has(s.partidoId) && !trampaIds.has(s.partidoId)).map((s) => { const m = byId.get(s.partidoId); return { partidoId: m.id, liga: m.liga, local: m.local, visitante: m.visitante, mercado: s.mercado || '1X / ML', probabilidad: Math.max(45, Math.min(86, Math.round(Number(s.probabilidad) || 65))), nota: s.nota || '', riesgo: s.riesgo || '', edge: s.edge || '' } })
    return { titulo: tk?.titulo || title, subtitulo: tk?.subtitulo || sub, unidades: uDiv, unidadesUnSoloDeporte: uUni, probConjunta: calcJointProb(selecciones), selecciones }
  }
  const sonadorSels = (Array.isArray(analysis.parleySonador?.selecciones) ? analysis.parleySonador.selecciones : []).filter((s) => preIds.has(s.partidoId) && !trampaIds.has(s.partidoId)).map((s) => { const m = byId.get(s.partidoId); return { partidoId: m.id, deporte: m.deporte === 'futbol' ? 'Fútbol' : m.deporte === 'nba' ? 'NBA' : 'LVBP', liga: m.liga, local: m.local, visitante: m.visitante, mercado: s.mercado || 'ML', probabilidad: Math.max(45, Math.min(86, Math.round(Number(s.probabilidad) || 60))) } })
  const sports = new Set(sonadorSels.map((s) => s.deporte))
  return {
    futbol: { dobleSegura: sanTk(analysis.futbol?.dobleSegura, 'Doble Segura · 2 Jugadas', 'Máxima convergencia estadística', 1.0, 1.5), combinada1: sanTk(analysis.futbol?.combinada1, 'Combinada 1 · La Más Segura', 'Base sólida', 0.5, 1.0), combinada2: sanTk(analysis.futbol?.combinada2, 'Combinada 2 · Mejor Pago', 'Valor +EV', 0.25, 0.5), trampa: futbolTrampa },
    nba: { dobleSegura: sanTk(analysis.nba?.dobleSegura, 'Doble Segura · 2 Jugadas', 'Revisar parte médico', 0.75, 1.5), combinada1: sanTk(analysis.nba?.combinada1, 'Combinada 1 · La Más Segura', 'Protección 1H', 0.5, 1.0), combinada2: sanTk(analysis.nba?.combinada2, 'Combinada 2 · Mejor Pago', 'Splits y descanso', 0.25, 0.5), trampa: nbaTrampa },
    parleySonador: { cintillo: sports.size === 1 && sports.has('Fútbol') ? 'FÚTBOL EUROPEO' : 'COMBINADO MULTI-DEPORTE', subtitulo: 'Correlación positiva, cero relleno · Tope estricto de banca', unidades: 0.25, selecciones: sonadorSels },
  }
}

async function run() {
  const clock = getVenezuelaClock()
  let previousData = null
  try { previousData = JSON.parse(await fs.readFile(OUTPUT_PATH, 'utf8')) } catch {}
  const cartelera = await fetchRealScoreboard(clock.fechaCompacta)
  const prePartidos = cartelera.filter((p) => p.estado === 'pre-partido')
  if (prePartidos.length === 0) {
    const fb = { ...(previousData || {}), actualizadoEn: clock.nowIso, jornada: clock.fecha, cicloActual: clock.ciclo, cartelera: cartelera.map(({ horaUtc, localRecord, visitanteRecord, ...rest }) => rest) }
    await fs.writeFile(OUTPUT_PATH, JSON.stringify(fb, null, 2) + '\n', 'utf8'); return
  }
  const yesterdayNbaTeams = await fetchYesterdayNbaTeams(clock.fecha)
  const compactMatches = await Promise.all(prePartidos.map(async (p) => {
    const extra = await fetchMatchSummaryContext(p, yesterdayNbaTeams)
    if (p.deporte === 'nba') { if (extra?.b2bLocal) p.b2bLocal = true; if (extra?.b2bVisita) p.b2bVisita = true }
    if (extra?.lineaMercado?.detalle || extra?.lineaMercado?.overUnder) p.linea = [extra.lineaMercado.detalle, extra.lineaMercado.overUnder ? `O/U ${extra.lineaMercado.overUnder}` : null].filter(Boolean).join(' · ')
    return { id: p.id, deporte: p.deporte, liga: p.liga, horaVet: p.horaVet, local: p.local.nombre, visitante: p.visitante.nombre, recordLocal: p.localRecord, recordVisitante: p.visitanteRecord, ...(extra || {}) }
  }))
  const userPrompt = `Fecha VET: ${clock.fecha} · Hora: ${clock.horaVet}\nCiclo: ${clock.ciclo}\n\nPartidos REALES pre-partido:\n${JSON.stringify(compactMatches, null, 2)}\n\nDevuelve JSON con notaOperativa, futbol ({dobleSegura,combinada1,combinada2,trampa}), nba ({dobleSegura,combinada1,combinada2,trampa}) y parleySonador ({selecciones}). En cada selección de dobleSegura, combinada1 y combinada2 incluye obligatoriamente: partidoId, mercado, probabilidad, nota (tesis con 2-3 datos reales), riesgo (contra-análisis crítico) y edge (lectura vs línea).`
  const candidateModels = Array.from(new Set([MODEL, 'gemini-flash-lite-latest', 'gemini-flash-latest']))
  let res = null
  for (const candidate of candidateModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidate)}:generateContent?key=${encodeURIComponent(API_KEY)}`
    for (let attempt = 1; attempt <= 2; attempt++) {
      res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] }, contents: [{ role: 'user', parts: [{ text: userPrompt }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } }) })
      if (res.ok || (res.status !== 503 && res.status !== 500)) break
      await new Promise((r) => setTimeout(r, 2000))
    }
    if (res?.ok) break
  }
  if (!res?.ok) throw new Error(`Error API Gemini (${res?.status}): ${await res?.text()}`)
  const payload = await res.json()
  const text = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || ''
  if (!text) throw new Error('Gemini devolvió una respuesta vacía.')
  const parsed = extractJson(text)
  const sanitized = sanitizeOutput(parsed, cartelera)

  let calibracion = previousData?.calibracion || { aciertoPorMercado: [], radarDeportes: [], evolucionBankroll: [], auditorias: [] }
  let historial = await loadHistorial()
  if (previousData?.jornada) historial = registrarBoletosJornada(historial, previousData)
  const auditRes = await auditarPendientes({ historial, calibracion, feeds: FEEDS, fechaHoy: clock.fecha, apiKey: API_KEY, model: MODEL })
  historial = auditRes.historial; calibracion = auditRes.calibracion

  const finalData = { actualizadoEn: clock.nowIso, jornada: clock.fecha, cicloActual: clock.ciclo, modoExposicion: 'dividida', notaOperativa: parsed.notaOperativa || `Cartelera real obtenida de ESPN y analizada con ${MODEL} bajo el Manual Maestro.`, cartelera: cartelera.map(({ horaUtc, localRecord, visitanteRecord, ...rest }) => rest), futbol: sanitized.futbol, nba: sanitized.nba, parleySonador: sanitized.parleySonador, calibracion }
  historial = registrarBoletosJornada(historial, finalData)
  await saveHistorial(historial)
  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true })
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(finalData, null, 2) + '\n', 'utf8')
  console.log(`✅ Actualizado ${OUTPUT_PATH} · Cartelera: ${finalData.cartelera.length} · Soñador: ${finalData.parleySonador.selecciones.length} · Auditorías: ${auditRes.auditadas}`)
}

run().catch((err) => { console.error('❌ Error:', err.message); process.exit(1) })
