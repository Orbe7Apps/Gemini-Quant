import fs from 'node:fs/promises'
import path from 'node:path'

const HISTORIAL_PATH = path.resolve(process.cwd(), 'public/data/historial_boletos.json')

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

export function registrarBoletosJornada(historial, jornadaData) {
  if (!jornadaData?.jornada) return historial
  const exists = historial.findIndex((h) => h.fecha === jornadaData.jornada)
  const snapshot = {
    fecha: jornadaData.jornada,
    auditado: exists >= 0 ? historial[exists].auditado : false,
    actualizadoEn: jornadaData.actualizadoEn,
    futbol: {
      dobleSegura: jornadaData.futbol?.dobleSegura || null,
      combinada1: jornadaData.futbol?.combinada1 || null,
      combinada2: jornadaData.futbol?.combinada2 || null,
    },
    nba: {
      dobleSegura: jornadaData.nba?.dobleSegura || null,
      combinada1: jornadaData.nba?.combinada1 || null,
      combinada2: jornadaData.nba?.combinada2 || null,
    },
    parleySonador: jornadaData.parleySonador || null,
  }
  if (exists >= 0) {
    if (!historial[exists].auditado) historial[exists] = snapshot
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
  return ids
}

async function fetchScoresForDate(fechaIso, feeds) {
  const fechaCompacta = fechaIso.replaceAll('-', '')
  const scores = new Map()
  await Promise.all(
    feeds.map(async (feed) => {
      try {
        const res = await fetch(`${feed.url}?dates=${fechaCompacta}`, { headers: { 'User-Agent': 'GeminiQuant/1.0' } })
        if (!res.ok) return
        const json = await res.json()
        for (const ev of json.events || []) {
          const comp = ev.competitions?.[0]
          if (!comp?.competitors || comp.competitors.length < 2) continue
          const home = comp.competitors.find((c) => c.homeAway === 'home') || comp.competitors[0]
          const away = comp.competitors.find((c) => c.homeAway === 'away') || comp.competitors[1]
          const id = `${feed.deporte}-${ev.id}`
          scores.set(id, {
            id, deporte: feed.deporte, liga: feed.liga,
            state: ev.status?.type?.state || 'pre',
            local: home.team?.shortDisplayName || home.team?.displayName || 'Local',
            visitante: away.team?.shortDisplayName || away.team?.displayName || 'Visitante',
            scoreLocal: home.score ?? null, scoreVisitante: away.score ?? null,
          })
        }
      } catch {}
    }),
  )
  return scores
}

function extractJson(text) {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim()
  const first = cleaned.indexOf('{'); const last = cleaned.lastIndexOf('}')
  if (first === -1 || last === -1) throw new Error('Respuesta de auditoría sin JSON válido.')
  return JSON.parse(cleaned.slice(first, last + 1))
}

export async function auditarPendientes({ historial, calibracion, feeds, fechaHoy, apiKey, model }) {
  const pendientes = historial.filter((h) => !h.auditado && h.fecha < fechaHoy)
  if (pendientes.length === 0) return { historial, calibracion, auditadas: 0 }

  let auditadas = 0
  const auditoriasExistentes = new Set((calibracion.auditorias || []).map((a) => a.fecha))

  for (const snapshot of pendientes) {
    if (auditoriasExistentes.has(snapshot.fecha)) { snapshot.auditado = true; continue }
    const ids = collectPartidoIds(snapshot)
    if (ids.size === 0) { snapshot.auditado = true; continue }

    const scoresMap = await fetchScoresForDate(snapshot.fecha, feeds)
    const resultados = []
    let todosFinalizados = true
    for (const id of ids) {
      const r = scoresMap.get(id)
      if (!r || r.state !== 'post') { todosFinalizados = false; break }
      resultados.push(r)
    }
    if (!todosFinalizados) {
      console.log(`⏳ Auditoría de ${snapshot.fecha} en espera: aún hay partidos sin finalizar.`)
      continue
    }

    const prompt = `Eres el auditor post-jornada de Gemini Quant. Evalúa EXACTAMENTE con estos marcadores oficiales FINALIZADOS si cada boleto acertó o falló. NO inventes datos.\n\nMarcadores oficiales (${snapshot.fecha}):\n${JSON.stringify(resultados, null, 2)}\n\nBoletos:\n${JSON.stringify({ futbol: { dobleSegura: snapshot.futbol?.dobleSegura?.selecciones, combinada1: snapshot.futbol?.combinada1?.selecciones, combinada2: snapshot.futbol?.combinada2?.selecciones }, nba: { dobleSegura: snapshot.nba?.dobleSegura?.selecciones, combinada1: snapshot.nba?.combinada1?.selecciones, combinada2: snapshot.nba?.combinada2?.selecciones }, parleySonador: snapshot.parleySonador?.selecciones }, null, 2)}\n\nDevuelve EXCLUSIVAMENTE JSON válido:\n{\n  "fecha": "${snapshot.fecha}",\n  "deporte": "Fútbol + NBA",\n  "dobleSegura": "Acertada / Fallada (detalle corto)",\n  "combinada1": "Acertada / Fallada (detalle corto)",\n  "combinada2": "Acertada / Fallada (detalle corto)",\n  "sonador": "Acertada / Fallada (X/Y patas)",\n  "ajuste": "Una frase clara explicando qué falló o qué funcionó y qué ajustar mañana."\n}`

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
    const res = await fetch(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.1, responseMimeType: 'application/json' } }),
    })
    if (!res.ok) continue
    const payload = await res.json()
    const text = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || ''
    if (!text) continue
    const audit = extractJson(text)
    calibracion.auditorias = [audit, ...(calibracion.auditorias || [])].slice(0, 30)
    snapshot.auditado = true
    auditadas += 1
  }
  return { historial, calibracion, auditadas }
}
