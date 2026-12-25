// Generador de tarjeta PNG de boleto lista para WhatsApp / Instagram (0 dependencias)

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.arcTo(x + w, y, x + w, y + h, rad)
  ctx.arcTo(x + w, y + h, x, y + h, rad)
  ctx.arcTo(x, y + h, x, y, rad)
  ctx.arcTo(x, y, x + w, y, rad)
  ctx.closePath()
}

function fitText(ctx, text, maxWidth) {
  const str = String(text || '')
  if (ctx.measureText(str).width <= maxWidth) return str
  let out = str
  while (out.length > 0 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1)
  }
  return `${out}…`
}

const VARIANT_COLORS = {
  doble: '#00C8FF',
  comb1: '#22C55E',
  comb2: '#F59E0B',
}

export async function shareTicketAsImage({
  ticket,
  title,
  fecha,
  variant = 'doble',
  theme = 'dark',
  format = 'card',
  stakeLabel = null,
}) {
  const picks = Array.isArray(ticket?.selecciones) ? ticket.selecciones : []
  if (picks.length === 0) return { ok: false, reason: 'empty' }

  const isLight = theme === 'light'
  const isStory = format === 'story'
  const accent = VARIANT_COLORS[variant] || '#00C8FF'
  const W = 1080
  const padX = 64
  const rowH = isStory ? 148 : 128
  const rowGap = isStory ? 22 : 18
  const headerH = isStory ? 268 : 240
  const footerH = isStory ? 168 : 148
  const cardInnerH = Math.max(760, headerH + picks.length * (rowH + rowGap) + footerH)
  const H = isStory ? 1920 : cardInnerH
  const cardTop = isStory ? Math.max(180, Math.round((H - cardInnerH) / 2)) : 36
  const cardHeight = isStory ? Math.min(cardInnerH, H - cardTop - 160) : H - 72

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // Fondo principal
  const bg = ctx.createLinearGradient(0, 0, W, H)
  if (isLight) {
    bg.addColorStop(0, '#F8FAFC')
    bg.addColorStop(1, '#E2E8F0')
  } else {
    bg.addColorStop(0, '#050C17')
    bg.addColorStop(0.5, '#091526')
    bg.addColorStop(1, '#040912')
  }
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Halos atmosféricos
  const glow = ctx.createRadialGradient(W * 0.82, isStory ? 260 : 90, 20, W * 0.82, isStory ? 260 : 90, isStory ? 560 : 420)
  glow.addColorStop(0, isLight ? 'rgba(14,165,233,0.14)' : 'rgba(56,189,248,0.18)')
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, isStory ? 900 : 520)

  if (isStory) {
    const glowBottom = ctx.createRadialGradient(W * 0.18, H - 240, 20, W * 0.18, H - 240, 520)
    glowBottom.addColorStop(0, isLight ? 'rgba(14,165,233,0.10)' : `${accent}26`)
    glowBottom.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = glowBottom
    ctx.fillRect(0, H - 820, W, 820)

    // Eyebrow superior para Stories
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.font = '700 22px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#0284C7' : accent
    ctx.fillText('BOLETO DEL DÍA · 9:16', W / 2, Math.max(96, cardTop - 64))
    ctx.textAlign = 'left'
  }

  // Tarjeta exterior
  roundRect(ctx, 36, cardTop, W - 72, cardHeight, 42)
  ctx.fillStyle = isLight ? 'rgba(255,255,255,0.92)' : 'rgba(14,24,43,0.82)'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.09)' : 'rgba(255,255,255,0.12)'
  ctx.stroke()

  // Marca Apex Quant + logo prisma simplificado
  const lx = padX + 20
  const ly = cardTop + 60
  ctx.beginPath()
  ctx.moveTo(lx + 18, ly - 18)
  ctx.lineTo(lx + 38, ly + 18)
  ctx.lineTo(lx - 2, ly + 18)
  ctx.closePath()
  ctx.fillStyle = '#00C8FF'
  ctx.fill()

  ctx.textBaseline = 'middle'
  ctx.font = '800 28px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = isLight ? '#0F172A' : '#FFFFFF'
  ctx.fillText('APEX QUANT', lx + 54, ly + 2)

  // Fecha arriba a la derecha
  const fechaLabel = fecha ? String(fecha) : new Date().toISOString().slice(0, 10)
  ctx.font = '600 22px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = isLight ? '#475569' : '#94A3B8'
  const fw = ctx.measureText(fechaLabel).width
  ctx.fillText(fechaLabel, W - padX - 20 - fw, ly + 2)

  // Línea separadora
  ctx.fillStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)'
  ctx.fillRect(padX + 16, cardTop + 100, W - (padX + 16) * 2, 2)

  // Dot + título del boleto
  const titleY = cardTop + 150
  ctx.beginPath()
  ctx.arc(padX + 26, titleY, 9, 0, Math.PI * 2)
  ctx.fillStyle = accent
  ctx.fill()

  ctx.font = '800 36px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = isLight ? '#0F172A' : '#FFFFFF'
  const unitsBase = `${(Number(ticket.unidades) || 0).toFixed(2)} U`
  const uText = stakeLabel ? `${unitsBase} · ${stakeLabel}` : unitsBase
  ctx.font = '700 23px Inter, system-ui, -apple-system, sans-serif'
  const uw = ctx.measureText(uText).width + 44
  const ux = W - padX - 18 - uw

  ctx.font = '800 36px Inter, system-ui, -apple-system, sans-serif'
  const cleanTitle = fitText(ctx, title || ticket.titulo || 'Boleto del día', ux - (padX + 70))
  ctx.fillText(cleanTitle, padX + 52, titleY + 1)

  // Pill de unidades (+ monto si banca configurada)
  roundRect(ctx, ux, titleY - 24, uw, 48, 24)
  ctx.fillStyle = isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)'
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.14)'
  ctx.stroke()
  ctx.font = '700 23px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = isLight ? '#0F172A' : '#E2E8F0'
  ctx.fillText(uText, ux + 22, titleY + 1)

  // Filas de selecciones
  let curY = cardTop + headerH - 36
  picks.forEach((sel) => {
    roundRect(ctx, padX + 16, curY, W - (padX + 16) * 2, rowH, 24)
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.035)' : 'rgba(255,255,255,0.045)'
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.07)' : 'rgba(255,255,255,0.07)'
    ctx.stroke()

    // Mercado
    ctx.font = '700 30px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#0F172A' : '#FFFFFF'
    ctx.fillText(fitText(ctx, sel.mercado, W - 360), padX + 46, curY + (isStory ? 52 : 46))

    // Partido
    const matchStr = `${sel.local?.nombre || ''} vs ${sel.visitante?.nombre || ''}`
    ctx.font = '500 22px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#475569' : '#94A3B8'
    ctx.fillText(fitText(ctx, matchStr, W - 360), padX + 46, curY + (isStory ? 96 : 86))

    // Badge probabilidad
    const prob = Math.max(0, Math.min(100, Number(sel.probabilidad) || 0))
    const pText = `${prob}%`
    ctx.font = '800 26px Inter, system-ui, -apple-system, sans-serif'
    const pw = ctx.measureText(pText).width + 42
    const px = W - padX - 42 - pw
    roundRect(ctx, px, curY + (isStory ? 44 : 34), pw, 52, 26)
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = accent
    ctx.stroke()
    ctx.fillStyle = isLight ? '#0F172A' : '#FFFFFF'
    ctx.fillText(pText, px + 21, curY + (isStory ? 71 : 61))

    // Barra inferior de probabilidad
    const bx = padX + 46
    const bw = W - (padX + 46) * 2
    const by = curY + rowH - 14
    roundRect(ctx, bx, by, bw, 5, 3)
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)'
    ctx.fill()
    roundRect(ctx, bx, by, Math.max(12, (bw * prob) / 100), 5, 3)
    ctx.fillStyle = accent
    ctx.fill()

    curY += rowH + rowGap
  })

  // Footer dentro de la tarjeta
  const fy = cardTop + cardHeight - 66
  ctx.fillStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)'
  ctx.fillRect(padX + 16, fy - 34, W - (padX + 16) * 2, 2)

  ctx.font = '500 20px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = '#64748B'
  ctx.fillText('Análisis cuantitativo · Solo con fines informativos', padX + 20, fy + 4)

  const probConj = Number(ticket?.probConjunta)
  if (Number.isFinite(probConj) && probConj > 0) {
    const cText = `Conjunta ${probConj.toFixed(1)}%`
    ctx.font = '800 25px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#0F172A' : accent
    const cw = ctx.measureText(cText).width
    ctx.fillText(cText, W - padX - 20 - cw, fy + 4)
  }

  if (isStory) {
    ctx.textAlign = 'center'
    ctx.font = '600 21px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#475569' : '#64748B'
    ctx.fillText('Apex Quant · Inteligencia cuantitativa deportiva', W / 2, H - 84)
    ctx.textAlign = 'left'
  }

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) return { ok: false, reason: 'blob' }

  const slug = String(title || 'boleto')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
  const suffix = isStory ? '-story' : ''
  const fileName = `apex-quant-${slug || 'boleto'}${suffix}-${fechaLabel}.png`
  const file = new File([blob], fileName, { type: 'image/png' })

  if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: `Apex Quant · ${title || 'Boleto'}`,
      })
      return { ok: true, mode: 'share' }
    } catch (err) {
      if (err?.name === 'AbortError') return { ok: false, reason: 'cancelled' }
    }
  }

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  return { ok: true, mode: 'download' }
}
