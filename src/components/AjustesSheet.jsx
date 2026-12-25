import React, { useEffect, useState } from 'react'
import { X, Palette, Type, Sparkles, Sliders, RotateCcw, RefreshCw, Check, Sun, Moon, Globe, ChevronDown, Wallet } from 'lucide-react'
import { LEAGUE_GROUPS, DEFAULT_ENABLED_LEAGUES } from '../utils/leagues'
import { formatStakeAmount } from '../utils/format'
import { LeagueBadge } from './LeagueBadge'

const ACCENT_OPTIONS = [
  { id: 'cyan', label: 'Cian', swatch: '#00C8FF' },
  { id: 'emerald', label: 'Verde', swatch: '#10B981' },
  { id: 'violet', label: 'Violeta', swatch: '#8B5CF6' },
  { id: 'amber', label: 'Ámbar', swatch: '#F59E0B' },
  { id: 'red', label: 'Rojo', swatch: '#EF4444' },
]

const NUMFONT_OPTIONS = [
  { id: 'outfit', label: 'Outfit', family: "'Outfit', sans-serif", desc: 'Moderna' },
  { id: 'jakarta', label: 'Jakarta', family: "'Plus Jakarta Sans', sans-serif", desc: 'Suave' },
  { id: 'inter', label: 'Inter', family: "'Inter', sans-serif", desc: 'Neutra' },
  { id: 'mono', label: 'Mono', family: "'JetBrains Mono', monospace", desc: 'Técnica' },
]

const MOTION_OPTIONS = [
  { id: 'suave', label: 'Suaves' },
  { id: 'rapida', label: 'Rápidas' },
  { id: 'reducida', label: 'Reducidas' },
]

const DENSITY_OPTIONS = [
  { id: 'comoda', label: 'Cómoda' },
  { id: 'compacta', label: 'Compacta' },
]

export function AjustesSheet({
  open,
  onClose,
  prefs,
  onPrefsChange,
  onResetPrefs,
  onReplayTour,
}) {
  const [closing, setClosing] = useState(false)
  const [openGroup, setOpenGroup] = useState(null)

  const enabledLeagues = Array.isArray(prefs.enabledLeagues) ? prefs.enabledLeagues : DEFAULT_ENABLED_LEAGUES

  const toggleLeague = (name) => {
    const exists = enabledLeagues.includes(name)
    const next = exists
      ? enabledLeagues.filter((l) => l !== name)
      : [...enabledLeagues, name]
    onPrefsChange({ enabledLeagues: next })
  }

  const toggleGroupAll = (group) => {
    const names = group.leagues.map((l) => l.name)
    const allOn = names.every((n) => enabledLeagues.includes(n))
    const next = allOn
      ? enabledLeagues.filter((l) => !names.includes(l))
      : Array.from(new Set([...enabledLeagues, ...names]))
    onPrefsChange({ enabledLeagues: next })
  }

  const closeMs = prefs.motion === 'reducida' ? 20 : prefs.motion === 'rapida' ? 165 : 295

  const handleClose = () => {
    if (closing) return
    setClosing(true)
    window.setTimeout(() => {
      setClosing(false)
      onClose()
    }, closeMs)
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') handleClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!open) return null

  const hardReload = () => {
    const url = new URL(window.location.href)
    url.searchParams.set('v', String(Date.now()))
    window.location.href = url.toString()
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-black/68 p-0 sm:items-center sm:p-4 ${
        closing ? 'gq-backdrop-out' : 'gq-backdrop-in'
      }`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Ajustes y apariencia"
    >
      <div
        className={`gq-scrollbar relative max-h-[84vh] w-full max-w-md overflow-y-auto overflow-x-hidden rounded-t-[28px] border border-white/14 bg-gradient-to-b from-[#0E182B]/97 to-[#070D1B]/99 shadow-[0_-16px_48px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.12)] sm:rounded-[26px] ${
          closing ? 'gq-modal-out' : 'gq-modal-in'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="sticky top-0 z-10 border-b border-white/8 bg-[#0B1426]/92 px-4 pt-2.5 pb-3 backdrop-blur-md">
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-200">
                <Sliders className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[15px] font-bold tracking-tight text-white">Ajustes</h2>
                <p className="text-[10.5px] text-slate-400">Apariencia, números y ligas</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-full border border-white/12 bg-white/8 p-1.5 text-slate-200 transition hover:bg-white/14"
              aria-label="Cerrar ajustes"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 px-4 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {/* Apariencia Oscuro / Claro */}
          <section className="rounded-2xl border border-white/8 bg-white/[0.035] p-3.5">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-bold text-white">
              {prefs.theme === 'light' ? (
                <Sun className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
              ) : (
                <Moon className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
              )}
              <span>Apariencia</span>
            </div>
            <div className="grid grid-cols-2 gap-1 rounded-full border border-white/10 bg-black/25 p-1">
              {[
                { id: 'dark', label: 'Oscuro', icon: Moon },
                { id: 'light', label: 'Claro (Blanco)', icon: Sun },
              ].map((opt) => {
                const Icon = opt.icon
                const active = (prefs.theme || 'dark') === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onPrefsChange({ theme: opt.id })}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[11px] font-semibold transition ${
                      active ? 'bg-white/14 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Mi Banca (1 U = 1%) */}
          <section className="rounded-2xl border border-white/8 bg-white/[0.035] p-3.5">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Wallet className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
                <span>Mi Banca (1 U = 1%)</span>
              </div>
              <span className="font-mono-num rounded-full border border-white/10 bg-black/25 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                {formatStakeAmount(1, prefs.bankroll, prefs.bankrollCurrency)
                  ? `1 U = ${formatStakeAmount(1, prefs.bankroll, prefs.bankrollCurrency)}`
                  : 'Opcional'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={Number(prefs.bankroll) > 0 ? prefs.bankroll : ''}
                onChange={(e) => {
                  const val = e.target.value === '' ? 0 : Math.max(0, Number(e.target.value) || 0)
                  onPrefsChange({ bankroll: val })
                }}
                placeholder="Ej: 100"
                aria-label="Monto total de tu banca"
                className="font-mono-num min-w-0 flex-1 rounded-full border border-white/12 bg-black/25 px-3.5 py-2 text-xs font-semibold text-white placeholder-slate-500 outline-none focus:border-[#38BDF8]/60"
              />
              <div className="inline-flex shrink-0 rounded-full border border-white/10 bg-black/25 p-0.5">
                {[
                  { id: 'USD', label: 'USD $' },
                  { id: 'Bs', label: 'Bs' },
                ].map((cur) => {
                  const active = (prefs.bankrollCurrency || 'USD') === cur.id
                  return (
                    <button
                      key={cur.id}
                      type="button"
                      onClick={() => onPrefsChange({ bankrollCurrency: cur.id })}
                      className={`rounded-full px-2.5 py-1.5 text-[10.5px] font-bold transition ${
                        active ? 'bg-white/16 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {cur.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </section>

          {/* Ligas y competiciones */}
          <section className="rounded-2xl border border-white/8 bg-white/[0.035] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Globe className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
                <span>Ligas y competiciones</span>
              </div>
              <span className="font-mono-num text-[10px] text-slate-400">
                {enabledLeagues.length} activas
              </span>
            </div>
            <p className="text-[10.5px] leading-snug text-slate-400">
              Elige qué ligas ves en Cartelera, Fútbol, Live y Múltiple (0 tokens extra).
            </p>
            <div className="space-y-1.5">
              {LEAGUE_GROUPS.map((group) => {
                const names = group.leagues.map((l) => l.name)
                const activeCount = names.filter((n) => enabledLeagues.includes(n)).length
                const allOn = activeCount === names.length
                const isOpen = openGroup === group.id
                return (
                  <div key={group.id} className="overflow-hidden rounded-xl border border-white/8 bg-black/15">
                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                      <button
                        type="button"
                        onClick={() => setOpenGroup(isOpen ? null : group.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <span className="text-sm">{group.icon}</span>
                        <span className="truncate text-[11.5px] font-bold text-white">{group.label}</span>
                        <span className="font-mono-num shrink-0 text-[10px] text-slate-400">
                          {activeCount}/{names.length}
                        </span>
                        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleGroupAll(group)}
                        className="shrink-0 rounded-full border border-white/12 px-2 py-0.5 text-[10px] font-semibold transition"
                        style={
                          allOn
                            ? {
                                backgroundColor: 'rgba(var(--gq-accent-rgb), 0.2)',
                                borderColor: 'rgba(var(--gq-accent-rgb), 0.45)',
                                color: 'var(--gq-accent-light)',
                              }
                            : { color: '#94A3B8' }
                        }
                      >
                        {allOn ? 'Todas' : activeCount > 0 ? 'Algunas' : 'Ninguna'}
                      </button>
                    </div>
                    {isOpen && (
                      <div className="flex flex-wrap gap-1.5 border-t border-white/6 px-3 py-2.5">
                        {group.leagues.map((lg) => {
                          const on = enabledLeagues.includes(lg.name)
                          return (
                            <button
                              key={lg.slug}
                              type="button"
                              onClick={() => toggleLeague(lg.name)}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition ${
                                on ? 'text-white' : 'border-white/10 bg-white/[0.03] text-slate-400'
                              }`}
                              style={
                                on
                                  ? {
                                      backgroundColor: 'rgba(var(--gq-accent-rgb), 0.2)',
                                      borderColor: 'rgba(var(--gq-accent-rgb), 0.45)',
                                      color: 'var(--gq-accent-light)',
                                    }
                                  : undefined
                              }
                            >
                              <LeagueBadge liga={lg.name} size="sm" />
                              <span>{lg.name}</span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {/* Tema de color */}
          <section className="rounded-2xl border border-white/8 bg-white/[0.035] p-3.5">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-bold text-white">
              <Palette className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
              <span>Color principal</span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {ACCENT_OPTIONS.map((opt) => {
                const active = prefs.accent === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onPrefsChange({ accent: opt.id })}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border py-2 text-[10px] font-semibold transition ${
                      active
                        ? 'border-white/30 bg-white/10 text-white'
                        : 'border-white/6 bg-white/[0.02] text-slate-400 hover:text-white'
                    }`}
                  >
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-full shadow-lg"
                      style={{
                        backgroundColor: opt.swatch,
                        boxShadow: active ? `0 0 14px ${opt.swatch}80` : 'none',
                      }}
                    >
                      {active && <Check className="h-3.5 w-3.5 text-slate-950" strokeWidth={3} />}
                    </span>
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Tipografía de números */}
          <section className="rounded-2xl border border-white/8 bg-white/[0.035] p-3.5">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-bold text-white">
              <Type className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
              <span>Tipografía de números</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {NUMFONT_OPTIONS.map((opt) => {
                const active = prefs.numFont === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onPrefsChange({ numFont: opt.id })}
                    className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-white/30 bg-white/10 text-white'
                        : 'border-white/6 bg-white/[0.02] text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-[11px] font-bold">{opt.label}</span>
                      <span className="text-[9.5px] text-slate-400">{opt.desc}</span>
                    </div>
                    <span
                      className="mt-1 text-[15px] font-bold tracking-tight"
                      style={{
                        fontFamily: opt.family,
                        fontVariantNumeric: 'tabular-nums',
                        color: active ? 'var(--gq-accent-light)' : 'inherit',
                      }}
                    >
                      14.500 · 82%
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Animaciones y densidad */}
          <section className="rounded-2xl border border-white/8 bg-white/[0.035] p-3.5 space-y-3.5">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-bold text-white">
                <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--gq-accent-light)' }} />
                <span>Animaciones</span>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-full border border-white/10 bg-black/25 p-1">
                {MOTION_OPTIONS.map((opt) => {
                  const active = prefs.motion === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onPrefsChange({ motion: opt.id })}
                      className={`rounded-full py-1.5 text-[11px] font-semibold transition ${
                        active ? 'bg-white/14 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold text-white">Densidad de vista</p>
              <div className="grid grid-cols-2 gap-1 rounded-full border border-white/10 bg-black/25 p-1">
                {DENSITY_OPTIONS.map((opt) => {
                  const active = prefs.density === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onPrefsChange({ density: opt.id })}
                      className={`rounded-full py-1.5 text-[11px] font-semibold transition ${
                        active ? 'bg-white/14 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div>
                <p className="text-xs font-bold text-white">Nota corta en móvil</p>
                <p className="text-[10.5px] text-slate-400">Muestra 1 línea del análisis en cada jugada</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.showNoteMobile}
                onClick={() => onPrefsChange({ showNoteMobile: !prefs.showNoteMobile })}
                className="relative h-6 w-11 shrink-0 rounded-full border border-white/15 transition-colors duration-200"
                style={{
                  backgroundColor: prefs.showNoteMobile
                    ? 'rgba(var(--gq-accent-rgb), 0.7)'
                    : 'rgba(255, 255, 255, 0.1)',
                }}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                    prefs.showNoteMobile ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Mantenimiento */}
          <div className="space-y-2">
            {onReplayTour && (
              <button
                type="button"
                onClick={() => {
                  handleClose()
                  window.setTimeout(() => onReplayTour(), closeMs + 40)
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#38BDF8]/30 bg-[#00C8FF]/10 py-2.5 text-xs font-semibold text-[#7DD3FC] transition hover:bg-[#00C8FF]/16"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ver guía paso a paso
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onResetPrefs}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/8 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restablecer
              </button>
              <button
                type="button"
                onClick={hardReload}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/8 hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Limpiar caché
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
