/**
 * Optimiza imágenes servidas desde el CDN oficial a miniaturas acordes al tamaño en pantalla.
 * Mantiene cualquier otra URL intacta.
 */
export function optImg(url, width = 96, height = 0) {
  if (!url || typeof url !== 'string') return url
  const prefix = 'https://a.espncdn.com/'
  if (!url.startsWith(prefix) || url.includes('/combiner/i?')) return url
  const path = url.slice(prefix.length - 1)
  const w = Math.max(24, Math.round(width))
  const h = height > 0 ? `&h=${Math.round(height)}` : ''
  return `${prefix}combiner/i?img=${encodeURIComponent(path)}&w=${w}${h}`
}
