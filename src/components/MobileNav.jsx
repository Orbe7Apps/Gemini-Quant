import React, { useState } from 'react'
import { Calendar, Dribbble, Sparkles, Plus, X, CheckCheck, Calculator, BarChart3, BookOpen, CalendarClock } from 'lucide-react'
import { SoccerBallIcon } from './Icons'

const PRIMARY_TABS = [
  { id: 'cartelera', label: 'Cartelera', icon: Calendar },
  { id: 'futbol', label: 'Fútbol', icon: SoccerBallIcon },
  { id: 'nba', label: 'NBA', icon: Dribbble },
  { id: 'sonador', label: 'Soñador', icon: Sparkles, accent: 'purple' },
]

const MORE_TABS = [
  { id: 'resultados', label: 'Resultados', desc: 'Parleys de días anteriores y marcadores', icon: CheckCheck, color: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/35' },
  { id: 'banca', label: 'Banca / +EV', desc: 'Asignación en U y calculadora de cuotas', icon: Calculator, color: 'text-[#38BDF8] bg-[#00C8FF]/15 border-[#00C8FF]/35' },
  { id: 'calibracion', label: 'Calibración', desc: 'Gráficos, donut y % de acierto', icon: BarChart3, color: 'text-purple-300 bg-purple-500/15 border-purple-500/35' },
  { id: 'siglas', label: 'Siglas', desc: 'Glosario con ejemplos reales', icon: BookOpen, color: 'text-amber-300 bg-amber-500/15 border-amber-500/35' },
  { id: 'agenda', label: 'Agenda', desc: 'Horarios VET y checklist Anti-Escudo', icon: CalendarClock, color: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/35' },
]

export function MobileNav({ activeTab, onSelectTab }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const isMoreActive = MORE_TABS.some((t) => t.id === activeTab)
  const handleSelect = (id) => { onSelectTab(id); setMenuOpen(false) }

  return (
    <>
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-xs md:hidden" onClick={() => setMenuOpen(false)} role="dialog" aria-modal="true" aria-label="Más secciones">
          <div className="gq-sheet-in w-full rounded-t-3xl border-t border-[#00C8FF]/35 bg-[#0A1827] px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_rgba(0,0,0,0.65)]" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-600/80" />
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300">Más secciones</span>
              <button type="button" onClick={() => setMenuOpen(false)} className="rounded-lg bg-slate-800/80 p-1.5 text-slate-300" aria-label="Cerrar menú"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid gap-2">
              {MORE_TABS.map((tab) => {
                const Icon = tab.icon
                const active = activeTab === tab.id
                return (
                  <button key={tab.id} type="button" onClick={() => handleSelect(tab.id)} className={`flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition ${active ? 'border-[#00C8FF]/60 bg-[#00C8FF]/12 text-white' : 'border-slate-800 bg-[#0E1F30]/90 text-slate-200 active:scale-[0.99]'}`}>
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${tab.color}`}><Icon className="h-4.5 w-4.5" /></span>
                    <div className="min-w-0 flex-1"><p className="text-sm font-bold text-white leading-tight">{tab.label}</p><p className="truncate text-[11px] text-slate-400">{tab.desc}</p></div>
                    {active && <span className="h-2 w-2 rounded-full bg-[#00C8FF]" />}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-cyan-500/25 bg-[#07131F]/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-lg md:hidden" aria-label="Navegación móvil">
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {PRIMARY_TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            const isPurple = tab.accent === 'purple'
            return (
              <button key={tab.id} type="button" onClick={() => handleSelect(tab.id)} className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${active ? (isPurple ? 'bg-[#7C3AED]/25 text-purple-200' : 'bg-[#00C8FF]/15 text-[#00C8FF]') : 'text-slate-400 active:scale-95'}`}>
                <Icon className="h-4.5 w-4.5" /><span className="leading-none">{tab.label}</span>
              </button>
            )
          })}
          <button type="button" onClick={() => setMenuOpen((v) => !v)} className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${menuOpen || isMoreActive ? 'bg-[#00C8FF]/15 text-[#00C8FF]' : 'text-slate-400 active:scale-95'}`} aria-expanded={menuOpen} aria-label="Abrir más opciones">
            <Plus className={`h-4.5 w-4.5 transition-transform ${menuOpen ? 'rotate-45' : ''}`} /><span className="leading-none">Más</span>
          </button>
        </div>
      </nav>
    </>
  )
}
