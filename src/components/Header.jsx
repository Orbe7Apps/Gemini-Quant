import React, { useState, useEffect } from 'react'
import { RefreshCw, Check, Pencil, Settings } from 'lucide-react'
import { Logo } from './Logo'
import { formatBs } from '../utils/format'

export function Header({
  bankroll,
  onBankrollChange,
  onReload,
  onOpenSettings,
  loading,
  activeTab,
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(bankroll))

  useEffect(() => {
    setDraft(String(bankroll))
  }, [bankroll])

  const unit = bankroll * 0.01
  const logoSport = activeTab === 'futbol' ? 'futbol' : activeTab === 'nba' ? 'nba' : 'default'

  const commitDraft = () => {
    const cleaned = Number(String(draft).replace(',', '.'))
    if (Number.isFinite(cleaned) && cleaned > 0) {
      onBankrollChange(cleaned)
    } else {
      setDraft(String(bankroll))
    }
    setEditing(false)
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#060B17]/75 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-2xl md:pt-0">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Logo sport={logoSport} size={34} />
          <div className="min-w-0 leading-tight">
            <h1 className="truncate text-[16px] font-bold tracking-tight text-white sm:text-lg">
              Apex <span style={{ color: 'var(--gq-accent-light)' }}>Quant</span>
            </h1>
            <p className="truncate text-[9.5px] text-slate-400 sm:text-[10.5px]">
              <span className="hidden sm:inline">Inteligencia cuantitativa · </span>
              <span className="font-mono-num">1 U = {formatBs(unit)}</span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <div className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-3 py-1.5 backdrop-blur-xl">
            {editing ? (
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={commitDraft}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitDraft()
                    if (e.key === 'Escape') {
                      setDraft(String(bankroll))
                      setEditing(false)
                    }
                  }}
                  autoFocus
                  className="font-mono-num w-24 rounded-lg bg-black/40 px-2 py-0.5 text-base font-bold text-white outline-none ring-1 ring-[#38BDF8]"
                />
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={commitDraft}
                  className="rounded-full p-0.5 text-emerald-400 hover:bg-emerald-500/15"
                  aria-label="Guardar bankroll"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="group flex items-center gap-1.5 text-left"
                title={`1 Unidad = ${formatBs(unit)} · Toca para editar`}
              >
                <span className="font-mono-num text-[12.5px] font-bold text-white sm:text-sm">
                  {formatBs(bankroll)}
                </span>
                <span className="hidden rounded-full bg-[#38BDF8]/15 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#7DD3FC] sm:inline">
                  1U: {formatBs(unit)}
                </span>
                <Pencil className="h-3 w-3 text-slate-400 transition group-hover:text-[#38BDF8]" />
              </button>
            )}
          </div>

          <button
            onClick={onReload}
            disabled={loading}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/6 text-slate-200 backdrop-blur-xl transition hover:border-white/30 hover:text-white disabled:opacity-50 sm:h-9 sm:w-9"
            title="Recargar datos de la jornada"
            aria-label="Recargar jornada"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} style={loading ? { color: 'var(--gq-accent-light)' } : undefined} />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/6 text-slate-200 backdrop-blur-xl transition hover:border-white/30 hover:text-white md:inline-flex"
            title="Ajustes y apariencia"
            aria-label="Abrir ajustes"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  )
}
