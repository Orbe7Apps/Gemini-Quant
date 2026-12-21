import React, { useState, useMemo } from 'react'
import { ShieldAlert, Filter, Lock } from 'lucide-react'
import { MatchupBadges } from '../TeamBadge'

const GROUPS = [
  { key: 'futbol', label: 'FÚTBOL EUROPA', icon: '⚽' },
  { key: 'nba', label: 'NBA', icon: '🏀' },
  { key: 'lvbp', label: 'LVBP', icon: '⚾' },
]

export function CarteleraTab({ cartelera, onSelectMatch }) {
  const [deporteFiltro, setDeporteFiltro] = useState('todos')
  const [soloPrepartido, setSoloPrepartido] = useState(false)

  const filtered = useMemo(() => cartelera.filter((p) => {
    if (deporteFiltro !== 'todos' && p.deporte !== deporteFiltro) return false
    if (soloPrepartido && p.estado !== 'pre-partido') return false
    return true
  }), [cartelera, deporteFiltro, soloPrepartido])

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold uppercase tracking-wide text-white sm:text-xl">Cartelera Oficial del Día (VET)</h2>
          <p className="text-xs text-slate-400">Horarios en formato AM/PM VET exclusivos en esta vista.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-700/80 bg-[#0E1F30] p-1">
            {[{ id: 'todos', label: 'Todos' }, { id: 'futbol', label: 'Fútbol' }, { id: 'nba', label: 'NBA' }, { id: 'lvbp', label: 'LVBP' }].map((item) => (
              <button key={item.id} onClick={() => setDeporteFiltro(item.id)} className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${deporteFiltro === item.id ? 'bg-[#00C8FF] text-[#07131F]' : 'text-slate-300 hover:text-white'}`}>{item.label}</button>
            ))}
          </div>
          <button onClick={() => setSoloPrepartido((v) => !v)} className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${soloPrepartido ? 'border-[#00C8FF]/70 bg-[#00C8FF]/15 text-[#00C8FF]' : 'border-slate-700/80 bg-[#0E1F30] text-slate-300 hover:border-slate-600'}`}>
            <Filter className="h-3.5 w-3.5" /> Solo pre-partido
          </button>
        </div>
      </div>
      {GROUPS.map((group) => {
        if (deporteFiltro !== 'todos' && deporteFiltro !== group.key) return null
        const items = filtered.filter((p) => p.deporte === group.key)
        if (items.length === 0) return null
        return (
          <section key={group.key} className="gq-card overflow-hidden rounded-2xl border border-[#0284C7]/55">
            <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#0369A1] px-4 py-2.5">
              <div className="flex items-center gap-2"><span className="text-base">{group.icon}</span><h3 className="text-sm font-extrabold uppercase tracking-wide text-white sm:text-base">{group.label}</h3></div>
              <span className="gq-dark-pill font-mono-num rounded-full px-3 py-0.5 text-[11px] font-extrabold text-white">{items.length} {items.length === 1 ? 'PARTIDO' : 'PARTIDOS'}</span>
            </div>
            <div className="divide-y divide-slate-700/45 bg-[#0E1F30]/95">
              {items.map((match) => {
                const isTrampa = match.filtro === 'trampa'
                const isBlocked = match.estado !== 'pre-partido'
                return (
                  <button key={match.id} type="button" onClick={() => onSelectMatch?.(match.id)} className={`flex w-full cursor-pointer flex-col gap-2 px-4 py-2.5 text-left transition sm:flex-row sm:items-center sm:justify-between ${isTrampa ? 'bg-[#F43F5E]/8 hover:bg-[#F43F5E]/14' : isBlocked ? 'opacity-70 hover:opacity-90' : 'hover:bg-[#00C8FF]/8'}`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="h-1.5 w-1.5 rounded-full bg-white shrink-0" />
                      <MatchupBadges local={match.local} visitante={match.visitante} size="sm" />
                      <div className="min-w-0 flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-white">{match.local.nombre} vs {match.visitante.nombre}</span>
                        <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">{match.liga}</span>
                        {isTrampa && <span className="inline-flex items-center gap-1 rounded bg-[#F43F5E]/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300"><ShieldAlert className="h-3 w-3" /> Trampa</span>}
                        {isBlocked && <span className="inline-flex items-center gap-1 rounded bg-slate-700/70 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300"><Lock className="h-3 w-3" /> En curso</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 pl-5 sm:pl-0">
                      <span className="font-mono-num text-sm font-semibold text-slate-200">{match.horaVet}</span>
                      <span className="text-xs font-bold text-[#00C8FF]/80">›</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
