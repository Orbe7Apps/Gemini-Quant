import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Calendar,
  Dribbble,
  Sparkles,
  Calculator,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCheck,
  Info,
} from 'lucide-react'
import { SoccerBallIcon } from './components/Icons'
import { Header } from './components/Header'
import { MobileNav } from './components/MobileNav'
import { SportTicketsView } from './components/TicketSection'
import { MatchDetailModal } from './components/MatchDetailModal'
import { CarteleraTab } from './components/tabs/CarteleraTab'
import { ParleySonadorTab } from './components/tabs/ParleySonadorTab'
import { BancaTab } from './components/tabs/BancaTab'
import { CalibracionTab } from './components/tabs/CalibracionTab'
import { ResultadosTab } from './components/tabs/ResultadosTab'
import { SiglasTab } from './components/tabs/SiglasTab'
import { AgendaTab } from './components/tabs/AgendaTab'

const BANKROLL_KEY = 'gemini_quant_bankroll_v1'
const MODO_KEY = 'gemini_quant_modo_v1'

const TABS = [
  { id: 'cartelera', label: 'Cartelera (VET)', icon: Calendar },
  { id: 'futbol', label: 'Fútbol Europeo', icon: SoccerBallIcon },
  { id: 'nba', label: 'NBA (Basket)', icon: Dribbble },
  { id: 'sonador', label: 'Parley Soñador', icon: Sparkles },
  { id: 'resultados', label: 'Resultados', icon: CheckCheck },
  { id: 'banca', label: 'Banca / +EV', icon: Calculator },
  { id: 'calibracion', label: 'Calibración', icon: BarChart3 },
  { id: 'siglas', label: 'Siglas', icon: BookOpen },
  { id: 'agenda', label: 'Agenda', icon: CalendarClock },
]

export default function App() {
  const [activeTab, setActiveTab] = useState('cartelera')
  const [bankroll, setBankroll] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(BANKROLL_KEY))
      return Number.isFinite(saved) && saved > 0 ? saved : 14500
    } catch {
      return 14500
    }
  })
  const [modoExposicion, setModoExposicion] = useState(() => {
    try {
      return localStorage.getItem(MODO_KEY) === 'unico' ? 'unico' : 'dividida'
    } catch {
      return 'dividida'
    }
  })

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedMatchId, setSelectedMatchId] = useState(null)

  const handleBankrollChange = useCallback((value) => {
    setBankroll(value)
    try {
      localStorage.setItem(BANKROLL_KEY, String(value))
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [])

  const handleModoChange = useCallback((modo) => {
    setModoExposicion(modo)
    try {
      localStorage.setItem(MODO_KEY, modo)
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [])

  const fetchJornada = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`./data/jornada.json?t=${Date.now()}`, {
        cache: 'no-store',
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      setData(json)
    } catch (err) {
      setError(`No se pudo cargar /data/jornada.json (${err.message}).`)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchJornada()
  }, [fetchJornada])

  const trampaIds = useMemo(() => {
    const ids = new Set()
    if (!data) return ids
    data.futbol?.trampa?.forEach((t) => ids.add(t.partidoId))
    data.nba?.trampa?.forEach((t) => ids.add(t.partidoId))
    return ids
  }, [data])

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        bankroll={bankroll}
        onBankrollChange={handleBankrollChange}
        onReload={fetchJornada}
        loading={loading}
        actualizadoEn={data?.actualizadoEn}
        activeTab={activeTab}
      />

      <nav className="hidden border-b border-slate-800/80 bg-[#0A1624]/80 md:block">
        <div className="gq-scrollbar mx-auto flex max-w-7xl justify-center gap-1.5 overflow-x-auto px-4 py-2.5 sm:px-6">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            const isSonador = tab.id === 'sonador'
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? isSonador
                      ? 'border-[#9333EA]/60 bg-gradient-to-r from-[#7C3AED] to-[#9333EA] text-white shadow-[0_0_16px_rgba(124,58,237,0.35)]'
                      : 'border-[#00C8FF]/60 bg-[#00C8FF]/15 text-[#00C8FF] shadow-[0_0_16px_rgba(0,200,255,0.18)]'
                    : 'border-transparent bg-[#0E1F33]/60 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 pb-24 sm:px-6 sm:py-5 md:pb-6">
        {error && (
          <div className="mb-4 rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        {!data && loading ? (
          <div className="gq-card flex h-64 items-center justify-center rounded-2xl text-sm text-slate-400">
            Cargando datos cuantitativos de la jornada…
          </div>
        ) : data ? (
          <>
            {data.cicloActual && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-[#0E1F33]/60 px-3.5 py-2 text-[11px] text-slate-300">
                <div className="flex items-center gap-2">
                  <Info className="h-3.5 w-3.5 text-[#00C8FF] shrink-0" />
                  <span>
                    <strong className="text-white">Ciclo:</strong> {data.cicloActual}
                  </span>
                </div>
                <span className="text-slate-400">
                  Modo activo:{' '}
                  <strong className="text-[#00C8FF]">
                    {modoExposicion === 'unico' ? '1 Deporte (3.25 U)' : 'Dividida (3.50 U)'}
                  </strong>
                </span>
              </div>
            )}

            <div key={activeTab} className="gq-fade-up">
              {activeTab === 'cartelera' && (
                <CarteleraTab
                  cartelera={data.cartelera}
                  onSelectMatch={setSelectedMatchId}
                />
              )}
              {activeTab === 'futbol' && (
                <SportTicketsView
                  title="Fútbol Europeo"
                  shortSport="FÚTBOL"
                  subtitle="Toca cualquier partido para ver estadísticas y criterio · Cero fútbol de América"
                  icon="⚽"
                  data={data.futbol}
                  bankroll={bankroll}
                  modoExposicion={modoExposicion}
                  onSelectMatch={setSelectedMatchId}
                />
              )}
              {activeTab === 'nba' && (
                <SportTicketsView
                  title="NBA (Basket)"
                  shortSport="NBA"
                  subtitle="Toca cualquier partido para ver estadísticas y criterio · Uso de 1H"
                  icon="🏀"
                  data={data.nba}
                  bankroll={bankroll}
                  modoExposicion={modoExposicion}
                  onSelectMatch={setSelectedMatchId}
                />
              )}
              {activeTab === 'sonador' && (
                <ParleySonadorTab
                  sonador={data.parleySonador}
                  sonadorCombinado={data.parleySonadorCombinado}
                  bankroll={bankroll}
                  trampaIds={trampaIds}
                  onSelectMatch={setSelectedMatchId}
                />
              )}
              {activeTab === 'resultados' && (
                <ResultadosTab bankroll={bankroll} />
              )}
              {activeTab === 'banca' && (
                <BancaTab
                  bankroll={bankroll}
                  modoExposicion={modoExposicion}
                  onModoChange={handleModoChange}
                />
              )}
              {activeTab === 'calibracion' && (
                <CalibracionTab calibracion={data.calibracion} />
              )}
              {activeTab === 'siglas' && <SiglasTab />}
              {activeTab === 'agenda' && <AgendaTab />}
            </div>
          </>
        ) : null}
      </main>

      <MatchDetailModal
        open={Boolean(selectedMatchId)}
        partidoId={selectedMatchId}
        data={data}
        onClose={() => setSelectedMatchId(null)}
      />

      <footer className="border-t border-slate-800/80 bg-[#0A1624]/80 px-4 py-3 pb-24 text-center text-[11px] text-slate-500 md:pb-3">
        Gemini Quant · Probabilidad pura e independencia de casas · Unidad base 1% del bankroll · Solo con fines informativos y de análisis estadístico.
      </footer>

      <MobileNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  )
}
