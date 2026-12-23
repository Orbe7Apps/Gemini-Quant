function parseNum(val) {
  const n = parseFloat(String(val ?? '').replace(/[^0-9.-]/g, ''))
  return Number.isFinite(n) ? n : null
}

function getStat(stats, name) {
  const row = (stats || []).find((s) => s.name === name)
  if (!row) return { h: null, a: null }
  return { h: parseNum(row.home), a: parseNum(row.away) }
}

function parseSoccerMinute(detail) {
  const str = String(detail || '').toUpperCase()
  if (str.includes('HT')) return 45
  if (str.includes('FT') || str.includes('FINAL')) return 90
  const m = str.match(/(\d+)/)
  return m ? Number(m[1]) : null
}

function parseNbaElapsedMinutes(detail) {
  const str = String(detail || '').toUpperCase()
  if (str.includes('HALF')) return 24
  if (str.includes('END OF')) {
    const q = str.match(/(\d)/)
    return q ? Number(q[1]) * 12 : null
  }
  const m = str.match(/(\d+):(\d+)\s*-\s*(\d)(?:ST|ND|RD|TH)/)
  if (m) {
    const minLeft = Number(m[1])
    const secLeft = Number(m[2])
    const quarter = Number(m[3])
    return (quarter - 1) * 12 + (12 - (minLeft + secLeft / 60))
  }
  const alt = str.match(/(\d)Q\s+(\d+):(\d+)/)
  if (alt) {
    const quarter = Number(alt[1])
    const minLeft = Number(alt[2])
    const secLeft = Number(alt[3])
    return (quarter - 1) * 12 + (12 - (minLeft + secLeft / 60))
  }
  return null
}

export function generateLiveSignals(match, liveStats) {
  const signals = []
  if (!match || !liveStats || liveStats.live?.state !== 'in') return signals

  const stats = liveStats.stats || []
  const hName = match.local?.nombre || 'Local'
  const aName = match.visitante?.nombre || 'Visita'
  const scoreH = Number(liveStats.live?.scoreHome ?? 0)
  const scoreA = Number(liveStats.live?.scoreAway ?? 0)
  const detail = liveStats.live?.detail || ''

  if (match.deporte === 'futbol') {
    const min = parseSoccerMinute(detail) ?? 45
    const pos = getStat(stats, 'possessionPct')
    const sot = getStat(stats, 'shotsOnTarget')
    const shots = getStat(stats, 'totalShots')
    const corners = getStat(stats, 'wonCorners')
    const reds = getStat(stats, 'redCards')

    // 1. Ventaja numérica (tarjeta roja)
    if (reds.h !== null && reds.a !== null && reds.h !== reds.a) {
      const advTeam = reds.h > reds.a ? aName : hName
      signals.push({
        mercado: `${advTeam} · DNB / Próximo gol`,
        etiqueta: 'Tarjeta roja',
        confianza: 74,
        riesgo: 'Medio',
        motivo: `${advTeam} juega con superioridad numérica tras expulsión rival al ${detail || `${min}'`}.`,
        tone: 'rose',
      })
    }

    // 2. Dominio ofensivo claro
    if (sot.h !== null && sot.a !== null && pos.h !== null && pos.a !== null && min >= 18 && min <= 78) {
      const hDom = pos.h >= 58 && sot.h - sot.a >= 2 && sot.h >= 3
      const aDom = pos.a >= 58 && sot.a - sot.h >= 2 && sot.a >= 3
      if (hDom || aDom) {
        const domTeam = hDom ? hName : aName
        const domPos = hDom ? pos.h : pos.a
        const domSot = hDom ? sot.h : sot.a
        const oppSot = hDom ? sot.a : sot.h
        const tied = scoreH === scoreA
        const trail = (hDom && scoreH < scoreA) || (aDom && scoreA < scoreH)
        signals.push({
          mercado: tied || trail ? `${domTeam} · Próximo gol o DNB Live` : `${domTeam} · Over +0.5 gol equipo`,
          etiqueta: 'Presión ofensiva',
          confianza: trail ? 68 : 72,
          riesgo: 'Medio',
          motivo: `${domTeam} domina ${domPos.toFixed(0)}% posesión y ${domSot} vs ${oppSot} tiros al arco (${min}').`,
          tone: 'emerald',
        })
      }
    }

    // 3. Partido abierto / ritmo de goles
    const totalShots = (shots.h ?? 0) + (shots.a ?? 0)
    const totalSot = (sot.h ?? 0) + (sot.a ?? 0)
    const totalGoals = scoreH + scoreA
    if (min <= 72 && (totalSot >= 6 || totalShots >= 14)) {
      signals.push({
        mercado: `Más de ${totalGoals + 0.5} goles (Over Live)`,
        etiqueta: 'Alta cadencia',
        confianza: totalSot >= 8 ? 71 : 65,
        riesgo: 'Medio',
        motivo: `Ritmo ofensivo alto: ${totalShots} tiros totales y ${totalSot} al arco antes del ${min}'.`,
        tone: 'cyan',
      })
    }

    // 4. Festival de córners (evita ruido temprano antes del 20')
    const totalCorners = (corners.h ?? 0) + (corners.a ?? 0)
    if (min >= 20 && min <= 72 && ((min <= 45 && totalCorners >= 6) || (min > 45 && totalCorners >= 9))) {
      const target = totalCorners + (min <= 45 ? 4.5 : 2.5)
      signals.push({
        mercado: `Más de ${target.toFixed(1)} córners`,
        etiqueta: 'Tendencia córners',
        confianza: 66,
        riesgo: 'Medio',
        motivo: `${totalCorners} córners acumulados al ${min}' (${corners.h ?? 0}-${corners.a ?? 0}).`,
        tone: 'amber',
      })
    }

    // 5. Cierre trabado
    if (min >= 58 && totalShots <= 10 && totalSot <= 3) {
      signals.push({
        mercado: `Menos de ${totalGoals + 1.5} goles (Under Live)`,
        etiqueta: 'Partido trabado',
        confianza: 69,
        riesgo: 'Bajo',
        motivo: `Muy pocas llegadas claras: solo ${totalShots} tiros y ${totalSot} al arco al ${min}'.`,
        tone: 'cyan',
      })
    }
  } else if (match.deporte === 'nba') {
    const elapsed = parseNbaElapsedMinutes(detail)
    const isOT = /\bOT\b|OVERTIME/i.test(String(detail || ''))
    const fg = getStat(stats, 'fieldGoalPct')
    const to = getStat(stats, 'turnovers')
    const ou = liveStats.odds?.overUnder ? Number(liveStats.odds.overUnder) : null
    const totalPts = scoreH + scoreA
    const diff = scoreH - scoreA
    const isGarbageTime = elapsed !== null && elapsed >= 34 && Math.abs(diff) >= 20

    // 1. Ritmo proyectado vs O/U pre-partido (ignora OT y palizas / garbage time)
    if (!isOT && !isGarbageTime && elapsed && elapsed >= 6 && elapsed <= 42 && ou) {
      const proj = (totalPts / elapsed) * 48
      const delta = proj - ou
      if (delta >= 7) {
        signals.push({
          mercado: `Over Live (proy. ${Math.round(proj)} pts)`,
          etiqueta: 'Ritmo alto',
          confianza: delta >= 12 ? 72 : 64,
          riesgo: 'Medio',
          motivo: `${totalPts} pts en ${elapsed.toFixed(1)} min proyectan ~${Math.round(proj)} vs línea ${ou}.`,
          tone: 'emerald',
        })
      } else if (delta <= -7) {
        signals.push({
          mercado: `Under Live (proy. ${Math.round(proj)} pts)`,
          etiqueta: 'Ritmo lento',
          confianza: delta <= -12 ? 72 : 64,
          riesgo: 'Medio',
          motivo: `${totalPts} pts en ${elapsed.toFixed(1)} min proyectan ~${Math.round(proj)} vs línea ${ou}.`,
          tone: 'cyan',
        })
      }
    }

    // 2. Brecha de efectividad TC% (solo en juego competitivo)
    if (!isGarbageTime && fg.h !== null && fg.a !== null && Math.abs(fg.h - fg.a) >= 7 && Math.abs(diff) <= 8) {
      const better = fg.h > fg.a ? hName : aName
      const bestPct = fg.h > fg.a ? fg.h : fg.a
      const worstPct = fg.h > fg.a ? fg.a : fg.h
      signals.push({
        mercado: `${better} · Ventaja ML / Spread Live`,
        etiqueta: 'Eficiencia TC%',
        confianza: 68,
        riesgo: 'Medio',
        motivo: `Juego cerrado pero ${better} tira ${bestPct.toFixed(1)}% vs ${worstPct.toFixed(1)}% en tiros de campo.`,
        tone: 'emerald',
      })
    }

    // 3. Pérdidas excesivas
    if (to.h !== null && to.a !== null && Math.abs(to.h - to.a) >= 5) {
      const cleanTeam = to.h < to.a ? hName : aName
      const messyTeam = to.h > to.a ? hName : aName
      signals.push({
        mercado: `Favor ${cleanTeam} (cuida el balón)`,
        etiqueta: 'Control de pérdidas',
        confianza: 63,
        riesgo: 'Medio',
        motivo: `${messyTeam} suma ${Math.max(to.h, to.a)} pérdidas vs ${Math.min(to.h, to.a)} de ${cleanTeam}.`,
        tone: 'amber',
      })
    }
  }

  return signals.sort((a, b) => b.confianza - a.confianza)
}

export function buildLiveAiPrompt(match, liveStats, signals, extra = {}) {
  const h = match.local?.nombre || 'Local'
  const a = match.visitante?.nombre || 'Visita'
  const recH = match.local?.record ? ` (${match.local.record})` : ''
  const recA = match.visitante?.record ? ` (${match.visitante.record})` : ''
  const score = `${liveStats?.live?.scoreHome ?? 0}-${liveStats?.live?.scoreAway ?? 0}`
  const clock = liveStats?.live?.detail || 'En curso'
  const periodsTxt = (liveStats?.live?.periods || [])
    .map((p) => `${p.label}: ${p.home}-${p.away}`)
    .join(', ')
  const statsTxt = (liveStats?.stats || [])
    .map((s) => `${s.label}: ${s.home} vs ${s.away}`)
    .join(' | ')
  const eventsTxt = (liveStats?.keyEvents || [])
    .map((e) => `${e.minute} ${e.label} ${e.player} (${e.teamName})`)
    .join(', ')
  const injuriesTxt = (liveStats?.injuries || [])
    .map((g) => `${g.team}: ${g.items.slice(0, 3).map((i) => `${i.name} (${i.status})`).join(', ')}`)
    .join(' | ')
  const sigTxt = (signals || [])
    .map((s) => `${s.mercado} (${s.confianza}%)`)
    .join('; ')
  const b2bTxt = [
    match.b2bLocal ? `${h} en B2B` : null,
    match.b2bVisita ? `${a} en B2B` : null,
  ]
    .filter(Boolean)
    .join(' · ')
  const prePicksTxt = (extra.prePicks || [])
    .map((p) => `${p.boleto}: ${p.mercado} (${p.probabilidad}%)`)
    .join('; ')
  const trampaTxt = extra.trampaMotivo
    ? `BLOQUEADO COMO TRAMPA PRE-PARTIDO: ${extra.trampaMotivo}`
    : null
  const lessonsTxt = (extra.recentLessons || []).slice(0, 2).join(' / ')

  return [
    `Analiza EN VIVO (Apex Quant) aplicando el mismo criterio estricto Anti-Trampa y piso -350 del motor principal:`,
    `- Partido: ${h}${recH} vs ${a}${recA} (${match.liga})`,
    `- Marcador actual: ${score} · ${clock}`,
    periodsTxt ? `- Parciales: ${periodsTxt}` : null,
    liveStats?.odds?.details ? `- Línea pre-partido: ${liveStats.odds.details} | O/U: ${liveStats.odds.overUnder ?? 'N/D'}` : null,
    b2bTxt ? `- Fatiga: ${b2bTxt}` : null,
    trampaTxt ? `- Alerta previa: ${trampaTxt}` : null,
    prePicksTxt ? `- Pick(s) pre-partido: ${prePicksTxt}` : null,
    injuriesTxt ? `- Bajas reportadas: ${injuriesTxt}` : null,
    statsTxt ? `- Estadísticas live: ${statsTxt}` : null,
    eventsTxt ? `- Eventos clave: ${eventsTxt}` : null,
    sigTxt ? `- Señales automáticas: ${sigTxt}` : null,
    lessonsTxt ? `- Lecciones recientes de auditoría: ${lessonsTxt}` : null,
  ]
    .filter(Boolean)
    .join('\n')
}
