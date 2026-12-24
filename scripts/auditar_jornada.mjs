import fs from 'node:fs/promises'
import path from 'node:path'

const HISTORIAL_PATH = path.resolve(process.cwd(), 'public/data/historial_boletos.json')

// Umbrales estándar de Pago Anticipado (Early Payout)
const EARLY_PAYOUT_SOCCER_GOALS = 2
const EARLY_PAYOUT_NBA_POINTS = 20

export async function loadHistorial() {
  try {
    const raw = await fs.readFile(HISTORIAL_PATH, 'utf8')
    const json = JSON.parse(raw)
    return Array.isArray(json) ? json : []
  } catch {
    return []
  }
}

export async function saveHistorial(historial) {
  await fs.mkdir(path.dirname(HISTORIAL_PATH), { recursive: true })
  await fs.writeFile(HISTORIAL_PATH, JSON.stringify(historial, null, 2) + '\n', 'utf8')
}

function keepNonEmptyTicket(nextTicket, prevTicket) {
  const nextCount = nextTicket?.selecciones?.length || 0
  if (nextCount > 0) return nextTicket
  const prevCount = prevTicket?.selecciones?.length || 0
  if (prevCount > 0) return prevTicket
  return nextTicket || prevTicket || null
}

export function registrarBoletosJornada(historial, jornadaData) {
  if (!jornadaData?.jornada) return historial
  const exists = historial.findIndex((h) => h.fecha === jornadaData.jornada)
  const prev = exists >= 0 ? historial[exists] : null
  const incomingIds = collectPartidoIds(jornadaData)
  if (incomingIds.size === 0 && !prev) return historial
  if (!prev && historial.length > 0) {
    const prevIds = collectPartidoIds(historial[0])
    if (prevIds.size > 0 && prevIds.size === incomingIds.size && [...incomingIds].every((id) => prevIds.has(id))) {
      return historial
    }
  }
  const snapshot = {
    fecha: jornadaData.jornada,
    auditado: prev ? prev.auditado : false,
    actualizadoEn: jornadaData.actualizadoEn,
    futbol: {
      dobleSegura: keepNonEmptyTicket(jornadaData.futbol?.dobleSegura, prev?.futbol?.dobleSegura),
      combinada1: keepNonEmptyTicket(jornadaData.futbol?.combinada1, prev?.futbol?.combinada1),
      combinada2: keepNonEmptyTicket(jornadaData.futbol?.combinada2, prev?.futbol?.combinada2),
    },
    nba: {
      dobleSegura: keepNonEmptyTicket(jornadaData.nba?.dobleSegura, prev?.nba?.dobleSegura),
      combinada1: keepNonEmptyTicket(jornadaData.nba?.combinada1, prev?.nba?.combinada1),
      combinada2: keepNonEmptyTicket(jornadaData.nba?.combinada2, prev?.nba?.combinada2),
    },
    parleySonador: keepNonEmptyTicket(jornadaData.parleySonador, prev?.parleySonador),
    parleySonadorCombinado: keepNonEmptyTicket(jornadaData.parleySonadorCombinado, prev?.parleySonadorCombinado),
  }
  if (exists >= 0) {
    if (!prev.auditado) {
      historial[exists] = snapshot
    }
  } else {
    historial.unshift(snapshot)
  }
  return historial.slice(0, 30)
}

function collectPartidoIds(snapshot) {
  const ids = new Set()
  const addTicket = (t) => t?.selecciones?.forEach((s) => ids.add(s.partidoId))
  addTicket(snapshot.futbol?.dobleSegura)
  addTicket(snapshot.futbol?.combinada1)
  addTicket(snapshot.futbol?.combinada2)
  addTicket(snapshot.nba?.dobleSegura)
  addTicket(snapshot.nba?.combinada1)
  addTicket(snapshot.nba?.combinada2)
  addTicket(snapshot.parleySonador)
  addTicket(snapshot.parleySonadorCombinado)
  return ids
}

function computeSoccerMaxLeads(details, homeId, awayId, finalHome, finalAway) {
  let h = 0
  let a = 0
  let maxLeadLocal = 0
  let maxLeadVisita = 0
  let sawScoring = false
  for (const d of Array.isArray(details) ? details : []) {
    if (!d?.scoringPlay) continue
    sawScoring = true
    const tid = String(d.team?.id || '')
    if (tid && tid === String(homeId)) h += 1
    else if (tid && tid === String(awayId)) a += 1
    if (h - a > maxLeadLocal) maxLeadLocal = h - a
    if (a - h > maxLeadVisita) maxLeadVisita = a - h
  }
  if (!sawScoring) {
    maxLeadLocal = Math.max(0, finalHome - finalAway)
    maxLeadVisita = Math.max(0, finalAway - finalHome)
  }
  return { maxLeadLocal, maxLeadVisita }
}

async function fetchNbaMaxLeads(eventId, finalHome, finalAway) {
  try {
    const res = await fetch(
      `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/summary?event=${eventId}`,
      { headers: { 'User-Agent': 'GeminiQuant/1.0' } },
    )
    if (!res.ok) return { maxLeadLocal: Math.max(0, finalHome - finalAway), maxLeadVisita: Math.max(0, finalAway - finalHome) }
    const j = await res.json()
    let maxLeadLocal = 0
    let maxLeadVisita = 0
    for (const p of j.plays || []) {
      const hs = Number(p.homeScore)
      const as = Number(p.awayScore)
      if (!Number.isFinite(hs) || !Number.isFinite(as)) continue
      if (hs - as > maxLeadLocal) maxLeadLocal = hs - as
      if (as - hs > maxLeadVisita) maxLeadVisita = as - hs
    }
    return { maxLeadLocal, maxLeadVisita }
  } catch {
    return { maxLeadLocal: Math.max(0, finalHome - finalAway), maxLeadVisita: Math.max(0, finalAway - finalHome) }
  }
}

async function fetchScoresForDate(fechaIso, feeds, neededIds = null) {
  const fechaCompacta = fechaIso.replaceAll('-', '')
  const scores = new Map()
  const nbaLeadJobs = []

  await Promise.all(
    feeds.map(async (feed) => {
      try {
        const res = await fetch(`${feed.url}?dates=${fechaCompacta}`, {
          headers: { 'User-Agent': 'GeminiQuant/1.0' },
        })
        if (!res.ok) return
        const json = await res.json()
        for (const ev of json.events || []) {
          const comp = ev.competitions?.[0]
          if (!comp?.competitors || comp.competitors.length < 2) continue
          const id = `${feed.deporte}-${ev.id}`
          if (neededIds && !neededIds.has(id)) continue

          const home = comp.competitors.find((c) => c.homeAway === 'home') || comp.competitors[0]
          const away = comp.competitors.find((c) => c.homeAway === 'away') || comp.competitors[1]
          const sLocal = Number(home.score ?? 0)
          const sVisita = Number(away.score ?? 0)
          const h1 =
            feed.deporte === 'nba' && Array.isArray(home.linescores) && home.linescores.length >= 2
              ? home.linescores.slice(0, 2).reduce((sum, q) => sum + Number(q?.value || 0), 0)
              : null
          const a1 =
            feed.deporte === 'nba' && Array.isArray(away.linescores) && away.linescores.length >= 2
              ? away.linescores.slice(0, 2).reduce((sum, q) => sum + Number(q?.value || 0), 0)
              : null

          const soccerLeads =
            feed.deporte === 'futbol'
              ? computeSoccerMaxLeads(comp.details, home.team?.id, away.team?.id, sLocal, sVisita)
              : { maxLeadLocal: Math.max(0, sLocal - sVisita), maxLeadVisita: Math.max(0, sVisita - sLocal) }

          const entry = {
            id,
            deporte: feed.deporte,
            liga: feed.liga,
            state: ev.status?.type?.state || 'pre',
            local: home.team?.shortDisplayName || home.team?.displayName || 'Local',
            visitante: away.team?.shortDisplayName || away.team?.displayName || 'Visitante',
            scoreLocal: sLocal,
            scoreVisitante: sVisita,
            firstHalfLocal: h1,
            firstHalfVisitante: a1,
            maxLeadLocal: soccerLeads.maxLeadLocal,
            maxLeadVisita: soccerLeads.maxLeadVisita,
          }
          scores.set(id, entry)

          if (feed.deporte === 'nba' && entry.state === 'post') {
            nbaLeadJobs.push(
              fetchNbaMaxLeads(ev.id, sLocal, sVisita).then((leads) => {
                entry.maxLeadLocal = leads.maxLeadLocal
                entry.maxLeadVisita = leads.maxLeadVisita
              }),
            )
          }
        }
      } catch {
        // Ignorar fallo de feed individual
      }
    }),
  )

  if (nbaLeadJobs.length > 0) await Promise.all(nbaLeadJobs)
  return scores
}

function norm(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function detectPickedSide(textN, sel) {
  const localName = norm(sel.local?.nombre || '')
  const visName = norm(sel.visitante?.nombre || '')
  const localShort = norm(sel.local?.corto || '')
  const visShort = norm(sel.visitante?.corto || '')

  const matchesTeam = (name, corto) => {
    if (name && name.length >= 3 && textN.includes(name)) return true
    if (name) {
      const tokens = name.split(/\s+/).filter((t) => t.length >= 4)
      if (tokens.some((t) => textN.includes(t))) return true
    }
    if (corto && corto.length >= 2 && new RegExp(`\\b${corto}\\b`, 'i').test(textN)) return true
    return false
  }

  const hasL = matchesTeam(localName, localShort)
  const hasV = matchesTeam(visName, visShort)
  if (hasL && !hasV) return 'local'
  if (hasV && !hasL) return 'visitante'
  if (/\b1x\b/.test(textN)) return 'local'
  if (/\bx2\b/.test(textN)) return 'visitante'
  return null
}

function checkTotalCondition(textN, totalPoints) {
  const m = textN.match(/(?:mas\s+de|menos\s+de|over|under)\s*(\d+(?:\.\d+)?)/i)
  if (!m) return null
  const line = Number(m[1])
  if (!Number.isFinite(line)) return null
  const isOver = /mas\s+de|over/.test(m[0])
  if (totalPoints === line) return 'push'
  return isOver ? (totalPoints > line ? 'win' : 'loss') : (totalPoints < line ? 'win' : 'loss')
}

export function evaluateSelection(sel, score) {
  if (!score || score.state !== 'post') {
    return { status: 'unknown', earlyPayout: false, bucket: null, deporte: null }
  }
  const textN = norm(sel.mercado)
  const depLabel = score.deporte === 'futbol' ? 'Fútbol' : score.deporte === 'nba' ? 'NBA' : 'Baseball'
  const is1H = /\b(1h|1ra mitad|primera mitad|mitad)\b/.test(textN)
  const sL = is1H && score.firstHalfLocal !== null ? score.firstHalfLocal : score.scoreLocal
  const sV = is1H && score.firstHalfVisitante !== null ? score.firstHalfVisitante : score.scoreVisitante
  const total = sL + sV
  const side = detectPickedSide(textN, sel)
  const earlyLeadLocal = score.maxLeadLocal || 0
  const earlyLeadVisita = score.maxLeadVisita || 0

  if (score.deporte === 'futbol') {
    const paLocal = !is1H && earlyLeadLocal >= EARLY_PAYOUT_SOCCER_GOALS
    const paVisita = !is1H && earlyLeadVisita >= EARLY_PAYOUT_SOCCER_GOALS

    // Combinadas tipo "Gana X y Más de 1.5 goles" o "1X y Más de 1.5 goles"
    const hasTotal = /(?:mas\s+de|menos\s+de|over|under)\s*\d/.test(textN)
    const hasDoubleChance = /\b(1x|x2|doble oportunidad|gana o empata|empata o gana)\b/.test(textN)
    const hasWin = /\b(gana|ml|moneyline|victoria)\b/.test(textN)

    if ((hasDoubleChance || hasWin) && hasTotal) {
      const totalRes = checkTotalCondition(textN, total)
      let sideRes = 'unknown'
      let earlyPayout = false
      if (hasDoubleChance) {
        if (side === 'local') {
          sideRes = sL >= sV || paLocal ? 'win' : 'loss'
          if (sL < sV && paLocal) earlyPayout = true
        } else if (side === 'visitante') {
          sideRes = sV >= sL || paVisita ? 'win' : 'loss'
          if (sV < sL && paVisita) earlyPayout = true
        }
      } else {
        if (side === 'local') {
          sideRes = sL > sV || paLocal ? 'win' : 'loss'
          if (sL <= sV && paLocal) earlyPayout = true
        } else if (side === 'visitante') {
          sideRes = sV > sL || paVisita ? 'win' : 'loss'
          if (sV <= sL && paVisita) earlyPayout = true
        }
      }
      if (sideRes !== 'unknown' && totalRes !== null) {
        const status = sideRes === 'win' && totalRes === 'win' ? 'win' : sideRes === 'loss' || totalRes === 'loss' ? 'loss' : 'push'
        return {
          status,
          earlyPayout: status === 'win' && earlyPayout,
          bucket: hasDoubleChance ? '1X / X2' : 'Goles +1.5',
          deporte: depLabel,
        }
      }
    }

    if (/\b(btts|ambos anotan|ambos marcan)\b/.test(textN)) {
      const neg = /\bno\b/.test(textN)
      const both = sL > 0 && sV > 0
      return { status: neg ? (!both ? 'win' : 'loss') : (both ? 'win' : 'loss'), earlyPayout: false, bucket: 'BTTS', deporte: depLabel }
    }

    if (/\bdnb\b|empate no accion/.test(textN)) {
      if (sL === sV) return { status: 'push', earlyPayout: false, bucket: 'DNB', deporte: depLabel }
      if (side === 'local') return { status: sL > sV || paLocal ? 'win' : 'loss', earlyPayout: sL <= sV && paLocal, bucket: 'DNB', deporte: depLabel }
      if (side === 'visitante') return { status: sV > sL || paVisita ? 'win' : 'loss', earlyPayout: sV <= sL && paVisita, bucket: 'DNB', deporte: depLabel }
    }

    if (hasDoubleChance) {
      if (side === 'local') {
        const win = sL >= sV || paLocal
        return { status: win ? 'win' : 'loss', earlyPayout: sL < sV && paLocal, bucket: '1X / X2', deporte: depLabel }
      }
      if (side === 'visitante') {
        const win = sV >= sL || paVisita
        return { status: win ? 'win' : 'loss', earlyPayout: sV < sL && paVisita, bucket: '1X / X2', deporte: depLabel }
      }
    }

    if (hasTotal && !hasWin && !hasDoubleChance) {
      const res = checkTotalCondition(textN, total)
      if (res) return { status: res, earlyPayout: false, bucket: 'Goles +1.5', deporte: depLabel }
    }

    if (hasWin || side) {
      if (side === 'local') {
        const win = sL > sV || paLocal
        return { status: win ? 'win' : 'loss', earlyPayout: sL <= sV && paLocal, bucket: 'Gana / ML', deporte: depLabel }
      }
      if (side === 'visitante') {
        const win = sV > sL || paVisita
        return { status: win ? 'win' : 'loss', earlyPayout: sV <= sL && paVisita, bucket: 'Gana / ML', deporte: depLabel }
      }
    }
  }

  if (score.deporte === 'nba') {
    const paLocal = !is1H && earlyLeadLocal >= EARLY_PAYOUT_NBA_POINTS
    const paVisita = !is1H && earlyLeadVisita >= EARLY_PAYOUT_NBA_POINTS

    // Totales (Over / Under)
    if (/(?:mas\s+de|menos\s+de|over|under)\s*\d/.test(textN)) {
      const res = checkTotalCondition(textN, total)
      if (res) return { status: res, earlyPayout: false, bucket: is1H ? '1H (1ra Mitad)' : 'Under/Over', deporte: depLabel }
    }

    // Spread / Hándicap
    const spreadMatch = textN.match(/([+-]\d+(?:\.\d+)?)/)
    if (spreadMatch && side) {
      const line = Number(spreadMatch[1])
      const margin = side === 'local' ? sL - sV : sV - sL
      const adj = margin + line
      const status = adj > 0 ? 'win' : adj < 0 ? 'loss' : 'push'
      return { status, earlyPayout: false, bucket: is1H ? '1H (1ra Mitad)' : 'Spread', deporte: depLabel }
    }

    // ML / Gana
    if (side) {
      if (side === 'local') {
        const win = sL > sV || paLocal
        return { status: win ? 'win' : 'loss', earlyPayout: sL <= sV && paLocal, bucket: is1H ? '1H (1ra Mitad)' : 'ML', deporte: depLabel }
      }
      if (side === 'visitante') {
        const win = sV > sL || paVisita
        return { status: win ? 'win' : 'loss', earlyPayout: sV <= sL && paVisita, bucket: is1H ? '1H (1ra Mitad)' : 'ML', deporte: depLabel }
      }
    }
  }

  return { status: 'unknown', earlyPayout: false, bucket: null, deporte: depLabel }
}

function summarizeGroup(tickets, scoresMap, labelPrefix = '') {
  const details = []
  let wins = 0
  let total = 0
  let anyPA = false

  for (const { label, ticket } of tickets) {
    const sels = ticket?.selecciones || []
    if (sels.length === 0) continue
    let tWins = 0
    let tLosses = 0
    let tEval = 0
    let tPA = false
    for (const sel of sels) {
      const score = scoresMap.get(sel.partidoId)
      const ev = evaluateSelection(sel, score)
      details.push({
        boleto: label,
        partidoId: sel.partidoId,
        mercado: sel.mercado,
        local: sel.local?.nombre,
        visitante: sel.visitante?.nombre,
        marcador: score ? `${score.scoreLocal}-${score.scoreVisitante}` : '—',
        mitad1: score && score.firstHalfLocal !== null ? `${score.firstHalfLocal}-${score.firstHalfVisitante}` : null,
        ...ev,
      })
      if (ev.status === 'win') {
        tWins += 1
        tEval += 1
        if (ev.earlyPayout) tPA = true
      } else if (ev.status === 'loss') {
        tLosses += 1
        tEval += 1
      }
    }
    if (tEval > 0) {
      total += 1
      if (tLosses === 0 && tWins > 0) {
        wins += 1
        if (tPA) anyPA = true
      }
    }
  }

  if (total === 0) return { text: 'Sin jugadas', details }
  const isAllWin = wins === total
  const paTag = anyPA ? ' · PA' : ''
  const text = isAllWin
    ? `Acertada (${wins}/${total}${paTag})`
    : `Fallada (${labelPrefix}${wins}/${total}${paTag})`
  return { text, details }
}

function summarizeParley(ticket, scoresMap) {
  const sels = ticket?.selecciones || []
  if (sels.length === 0) return { text: 'Sin jugadas', details: [] }
  const details = []
  let wins = 0
  let losses = 0
  let anyPA = false

  for (const sel of sels) {
    const score = scoresMap.get(sel.partidoId)
    const ev = evaluateSelection(sel, score)
    details.push({
      boleto: 'Soñador',
      partidoId: sel.partidoId,
      mercado: sel.mercado,
      local: sel.local?.nombre,
      visitante: sel.visitante?.nombre,
      marcador: score ? `${score.scoreLocal}-${score.scoreVisitante}` : '—',
      mitad1: score && score.firstHalfLocal !== null ? `${score.firstHalfLocal}-${score.firstHalfVisitante}` : null,
      ...ev,
    })
    if (ev.status === 'win') {
      wins += 1
      if (ev.earlyPayout) anyPA = true
    } else if (ev.status === 'loss') {
      losses += 1
    }
  }

  const evalCount = wins + losses
  if (evalCount === 0) return { text: 'Sin jugadas', details }
  const paTag = anyPA ? ' · PA' : ''
  const text =
    losses === 0 && wins > 0
      ? `Acertada (${wins}/${evalCount} patas${paTag})`
      : `Fallada (${wins}/${evalCount} patas${paTag})`
  return { text, details }
}

function updateRealMarketStats(calibracion, allEvaluatedLegs) {
  const realMap = calibracion.estadisticasReales ? { ...calibracion.estadisticasReales } : {}
  const seenKey = new Set()

  for (const leg of allEvaluatedLegs) {
    if (!leg.bucket || !leg.deporte) continue
    if (leg.status !== 'win' && leg.status !== 'loss') continue
    const dedupe = `${leg.partidoId}|${leg.mercado}`
    if (seenKey.has(dedupe)) continue
    seenKey.add(dedupe)

    const key = `${leg.deporte}|${leg.bucket}`
    if (!realMap[key]) realMap[key] = { deporte: leg.deporte, mercado: leg.bucket, wins: 0, total: 0 }
    realMap[key].total += 1
    if (leg.status === 'win') realMap[key].wins += 1
  }

  calibracion.estadisticasReales = realMap
  const merged = new Map()
  for (const row of Array.isArray(calibracion.aciertoPorMercado) ? calibracion.aciertoPorMercado : []) {
    if (!row?.mercado || !row?.deporte) continue
    const dep = row.deporte === 'LVBP' ? 'Baseball' : row.deporte
    const key = `${dep}|${row.mercado}`
    merged.set(key, { ...row, deporte: dep })
  }

  for (const r of Object.values(realMap)) {
    if (!r || r.total <= 0) continue
    const dep = r.deporte === 'LVBP' ? 'Baseball' : r.deporte
    const key = `${dep}|${r.mercado}`
    merged.set(key, {
      mercado: r.mercado,
      deporte: dep,
      acierto: Math.round((r.wins / r.total) * 100),
      muestra: r.total,
    })
  }

  const updatedRows = Array.from(merged.values()).sort(
    (a, b) => a.deporte.localeCompare(b.deporte) || (b.muestra || 0) - (a.muestra || 0),
  )

  if (updatedRows.length > 0) {
    calibracion.aciertoPorMercado = updatedRows
  }
}

function extractJson(text) {
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim()
  const first = cleaned.indexOf('{')
  const last = cleaned.lastIndexOf('}')
  if (first === -1 || last === -1) throw new Error('Respuesta de auditoría sin JSON válido.')
  return JSON.parse(cleaned.slice(first, last + 1))
}

export async function auditarPendientes({ historial, calibracion, feeds, fechaHoy, apiKey, model }) {
  const pendientes = historial.filter((h) => !h.auditado && h.fecha < fechaHoy)
  if (pendientes.length === 0) return { historial, calibracion, auditadas: 0 }

  let auditadas = 0
  const auditoriasExistentes = new Set((calibracion.auditorias || []).map((a) => a.fecha))

  for (const snapshot of pendientes) {
    if (auditoriasExistentes.has(snapshot.fecha)) {
      snapshot.auditado = true
      continue
    }
    const ids = collectPartidoIds(snapshot)
    if (ids.size === 0) {
      snapshot.auditado = true
      continue
    }

    const scoresMap = await fetchScoresForDate(snapshot.fecha, feeds, ids)
    let todosFinalizados = true
    for (const id of ids) {
      const r = scoresMap.get(id)
      if (!r || r.state !== 'post') {
        todosFinalizados = false
        break
      }
    }
    if (!todosFinalizados) {
      console.log(`⏳ Auditoría de ${snapshot.fecha} en espera: aún hay partidos sin finalizar.`)
      continue
    }

    // 1. Cálculo 100% determinístico (igual que ResultadosTab + Pago Anticipado)
    const dobleRes = summarizeGroup(
      [
        { label: 'Fútbol · Doble Segura', ticket: snapshot.futbol?.dobleSegura },
        { label: 'NBA · Doble Segura', ticket: snapshot.nba?.dobleSegura },
      ],
      scoresMap,
    )
    const comb1Res = summarizeGroup(
      [
        { label: 'Fútbol · Combinada 1', ticket: snapshot.futbol?.combinada1 },
        { label: 'NBA · Combinada 1', ticket: snapshot.nba?.combinada1 },
      ],
      scoresMap,
    )
    const comb2Res = summarizeGroup(
      [
        { label: 'Fútbol · Combinada 2', ticket: snapshot.futbol?.combinada2 },
        { label: 'NBA · Combinada 2', ticket: snapshot.nba?.combinada2 },
      ],
      scoresMap,
    )
    const sonadorRes = summarizeParley(snapshot.parleySonador, scoresMap)
    const sgpRes = summarizeParley(snapshot.parleySonadorCombinado, scoresMap)

    const allLegs = [
      ...dobleRes.details,
      ...comb1Res.details,
      ...comb2Res.details,
      ...sonadorRes.details,
      ...sgpRes.details,
    ]
    updateRealMarketStats(calibracion, allLegs)

    // 2. Gemini SOLO redacta el ajuste táctico usando los resultados YA calculados en código
    let ajuste = 'Ajuste registrado con resultados reales verificados (sin respuesta IA).'
    try {
      const prompt = `
Eres el analista de mejora continua de Apex Quant.
Estos son los resultados REALES ya calculados con marcadores oficiales de ESPN (incluyendo 1H Q1+Q2 y Pago Anticipado PA si aplica).
PROHIBIDO contradecir estos resultados o inventar marcadores.

Fecha: ${snapshot.fecha}
Resumen exacto:
- Doble Segura: ${dobleRes.text}
- Combinada 1: ${comb1Res.text}
- Combinada 2: ${comb2Res.text}
- Parley Soñador: ${sonadorRes.text}
- Parley Combinado (SGP): ${sgpRes.text}

Detalle de patas:
${JSON.stringify(allLegs.map((l) => ({ boleto: l.boleto, partido: `${l.local} vs ${l.visitante}`, mercado: l.mercado, marcador: l.marcador, mitad1: l.mitad1, resultado: l.status, pagoAnticipado: l.earlyPayout })), null, 2)}

Devuelve EXCLUSIVAMENTE JSON válido:
{ "ajuste": "1 frase práctica y concreta explicando qué falló o qué funcionó y qué ajustar en los próximos picks." }
`.trim()

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(45000),
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0, responseMimeType: 'application/json' },
        }),
      })
      if (res.ok) {
        const payload = await res.json()
        const text = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || ''
        if (text) {
          const parsed = extractJson(text)
          if (parsed?.ajuste) ajuste = String(parsed.ajuste).trim()
        }
      }
    } catch {
      // Mantiene ajuste determinístico de respaldo
    }

    const deportes = []
    if ((snapshot.futbol?.dobleSegura?.selecciones?.length || 0) > 0 || (snapshot.futbol?.combinada1?.selecciones?.length || 0) > 0) deportes.push('Fútbol')
    if ((snapshot.nba?.dobleSegura?.selecciones?.length || 0) > 0 || (snapshot.nba?.combinada1?.selecciones?.length || 0) > 0) deportes.push('NBA')

    const audit = {
      fecha: snapshot.fecha,
      deporte: deportes.join(' + ') || 'Fútbol + NBA',
      dobleSegura: dobleRes.text,
      combinada1: comb1Res.text,
      combinada2: comb2Res.text,
      sonador: sonadorRes.text,
      sgp: sgpRes.text !== 'Sin jugadas' ? sgpRes.text : undefined,
      ajuste,
    }

    calibracion.auditorias = [audit, ...(calibracion.auditorias || [])].slice(0, 30)
    snapshot.auditado = true
    auditadas += 1
  }

  return { historial, calibracion, auditadas }
}
