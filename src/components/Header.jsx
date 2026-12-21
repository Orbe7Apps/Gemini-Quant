import React, { useState, useEffect } from 'react'
import { RefreshCw, Wallet, Check, Pencil } from 'lucide-react'
import { Logo } from './Logo'
import { formatBs, formatUpdatedAt } from '../utils/format'

export function Header({
  bankroll,
  onBankrollChange,
  onReload,
  loading,
  actualizadoEn,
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
    <header className="sticky top-0 z-40 border-b border-cyan-500/20 bg-[#0A1624]/92 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2.5 px-3 py-2.5 sm:flex-row sm:flex-wrap sm:gap-3 sm:px-6 sm:py-3">
        <div className="flex items-center justify-center gap-2.5 sm:justify-start sm:gap-3">
          <Logo sport={logoSport} size={42} />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-extrabold tracking-wider text-white sm:text-xl">
                GEMINI <span className="text-[#00C8FF]">QUANT</span>
              </h1>
              <span className="hidden rounded-full border border-[#00C8FF]/30 bg-[#00C8FF]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#00C8FF] sm:inline-flex">
                VET · UTC-4
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Inteligencia cuantitativa · Actualizado:{' '}
              <span className="text-slate-300 font-medium">{formatUpdatedAt(actualizadoEn)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end sm:gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0E1F33] px-3 py-1.5">
            <Wallet className="h-4 w-4 text-[#00C8FF] shrink-0" />
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Bankroll
              </span>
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
                    className="font-mono-num w-24 rounded bg-[#0A1624] px-1.5 py-0.5 text-sm font-bold text-white outline-none ring-1 ring-[#00C8FF]"
                  />
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={commitDraft}
                    className="rounded p-0.5 text-emerald-400 hover:bg-emerald-500/15"
                    aria-label="Guardar bankroll"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setEditing(true)}
                  className="group flex items-center gap-1.5 text-left"
                  title="Toca para editar tu bankroll"
                >
                  <span className="font-mono-num text-sm font-bold text-white">
                    {formatBs(bankroll)}
                  </span>
                  <Pencil className="h-3 w-3 text-slate-500 transition group-hover:text-[#00C8FF]" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-[#00C8FF]/30 bg-[#00C8FF]/10 px-3 py-1.5">
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#00C8FF]/90">
                1 Unidad (1%)
              </span>
              <span className="font-mono-num text-sm font-extrabold text-[#00C8FF]">
                {formatBs(unit)}
              </span>
            </div>
          </div>

          <button
            onClick={onReload}
            disabled={loading}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#0E1F33] text-slate-300 transition hover:border-[#00C8FF]/50 hover:text-[#00C8FF] disabled:opacity-50"
            title="Recargar datos de /data/jornada.json"
            aria-label="Recargar jornada"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-[#00C8FF]' : ''}`} />
          </button>
        </div>
      </div>
    </header>
  )
}
