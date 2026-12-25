export function formatBs(amount) {
  const num = Number.isFinite(amount) ? amount : 0
  return (
    num.toLocaleString('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + ' Bs'
  )
}

export function formatUnits(u) {
  const num = Number.isFinite(u) ? u : 0
  return `${num.toFixed(2).replace(/\.00$/, '.0')} U`
}

export function formatStakeAmount(units, bankroll, currency = 'USD') {
  const br = Number(bankroll)
  const u = Number(units)
  if (!Number.isFinite(br) || br <= 0 || !Number.isFinite(u) || u <= 0) return null
  const amount = br * 0.01 * u
  if (currency === 'Bs') {
    return `${amount.toLocaleString('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} Bs`
  }
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatPct(p, decimals = 1) {
  const num = Number.isFinite(p) ? p : 0
  return `${num.toFixed(decimals)}%`
}

export function americanToImplied(odds) {
  const num = Number(odds)
  if (!Number.isFinite(num) || num === 0) return null
  if (num < 0) {
    const abs = Math.abs(num)
    return abs / (abs + 100)
  }
  return 100 / (num + 100)
}

export function impliedToDecimal(prob) {
  if (!Number.isFinite(prob) || prob <= 0) return null
  return 1 / prob
}

export function americanToDecimal(odds) {
  const num = Number(odds)
  if (!Number.isFinite(num) || num === 0) return null
  if (num < 0) return 1 + 100 / Math.abs(num)
  return 1 + num / 100
}

export function getTrafficLight(probPct) {
  if (probPct >= 70) {
    return {
      key: 'verde',
      label: 'Alta',
      range: '70%+',
      color: '#16A34A',
      bg: 'bg-[#16A34A]/15',
      border: 'border-[#16A34A]/40',
      text: 'text-emerald-400',
      dot: 'bg-emerald-400',
    }
  }
  if (probPct >= 55) {
    return {
      key: 'amarillo',
      label: 'Media',
      range: '55–69%',
      color: '#F59E0B',
      bg: 'bg-[#F59E0B]/15',
      border: 'border-[#F59E0B]/40',
      text: 'text-amber-400',
      dot: 'bg-amber-400',
    }
  }
  return {
    key: 'naranja',
    label: 'Valor',
    range: '45–54%',
    color: '#F97316',
    bg: 'bg-orange-500/15',
    border: 'border-orange-500/40',
    text: 'text-orange-400',
    dot: 'bg-orange-400',
  }
}

export function formatUpdatedAt(isoString) {
  if (!isoString) return 'Sin fecha'
  try {
    const date = new Date(isoString)
    return date.toLocaleString('es-VE', {
      timeZone: 'America/Caracas',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  } catch {
    return isoString
  }
}
