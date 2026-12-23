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
  Radio,
} from 'lucide-react'
import { SoccerBallIcon } from './components/Icons'
import { Header } from './components/Header'
import { MobileNav } from './components/MobileNav'
import { SportTicketsView } from './components/TicketSection'
import { MatchDetailModal } from './components/MatchDetailModal'
import { AjustesSheet } from './components/AjustesSheet'
import { CarteleraTab } from './components/tabs/CarteleraTab'
import { ParleySonadorTab } from './components/tabs/ParleySonadorTab'
import { BancaTab } from './components/tabs/BancaTab'
import { CalibracionTab } from './components/tabs/CalibracionTab'
import { ResultadosTab } from './components/tabs/ResultadosTab'
import { SiglasTab } from './components/tabs/SiglasTab'
import { AgendaTab } from './components/tabs/AgendaTab'
import { LiveTab } from './components/tabs/LiveTab'
import { DEFAULT_ENABLED_LEAGUES } from './utils/leagues'

const BANKROLL_KEY = 'gemini_quant_bankroll_v1'
const MODO_KEY = 'gemini_quant_modo_v1'
const PREFS_KEY = 'gemini_quant_prefs_v1'

const DEFAULT_PREFS = {
  theme: 'dark',
  accent: 'cyan',
  numFont: 'outfit',
  motion: 'suave',
  density: 'comoda',
  showNoteMobile: true,
  enabledLeagues: DEFAULT_ENABLED_LEAGUES,
}

const TABS = [
  { id: 'cartelera', label: 'Cartelera (VET)', icon: Calendar },
  { id: 'live', label: 'Apuestas Live', icon: Radio },
  { id: 'futbol', label: 'Fútbol Europeo', icon: SoccerBallIcon },
  { id: 'nba', label: 'Basket', icon: Dribbble },
  { id: 'sonador', label: 'Parley Soñador', icon: Sparkles },
  { id: 'resultados', label: 'Resultados', icon: CheckCheck },
  { id: 'banca', label: 'Banca / +EV', icon: Calculator },
  { id: 'calibracion', label: 'Calibración', icon: BarChart3 },
  { id: 'siglas', label: 'Siglas', icon: BookOpen },
  { id: 'agenda', label: 'Agenda', icon: CalendarClock },
]

export default function App() {
  const [activeTab, setActiveTab] = useState('cartelera')
  const [tabExiting, setTabExiting] = useState(false)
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
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [liveCount, setLiveCount] = useState(0)
  const [prefs, setPrefs] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null')
      if (!raw || typeof raw !== 'object') return DEFAULT_PREFS
      const merged = { ...DEFAULT_PREFS, ...raw }
      if (merged.accent === 'rose') merged.accent = 'red'
      return merged
    } catch {
      return DEFAULT_PREFS
    }
  })

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = prefs.theme || 'dark'
    root.dataset.accent = prefs.accent
    root.dataset.numfont = prefs.numFont
    root.dataset.motion = prefs.motion
    root.dataset.density = prefs.density
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute('content', prefs.theme === 'light' ? '#F3F6FB' : '#07131F')
    }
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [prefs])

  const handlePrefsChange = useCallback((patch) => {
    setPrefs((prev) => ({ ...prev, ...patch }))
  }, [])

  const handleResetPrefs = useCallback(() => {
    setPrefs(DEFAULT_PREFS)
  }, [])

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

  const handleSelectTab = useCallback((nextTab) => {
    if (nextTab === activeTab) return
    setTabExiting(true)
    window.setTimeout(() => {
      setActiveTab(nextTab)
      setTabExiting(false)
    }, 130)
  }, [activeTab])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [activeTab])

  const trampaIds = useMemo(() => {
    const ids = new Set()
    if (!data) return ids
    data.futbol?.trampa?.forEach((t) => ids.add(t.partidoId))
    data.nba?.trampa?.forEach((t) => ids.add(t.partidoId))
    return ids
  }, [data])

  const filteredData = useMemo(() => {
    if (!data) return null
    const enabled = new Set(
      Array.isArray(prefs.enabledLeagues) ? prefs.enabledLeagues : DEFAULT_ENABLED_LEAGUES,
    )
    const keepMatch = (item) => !item?.liga || enabled.has(item.liga)
    const filterTicket = (t) => {
      if (!t) return t
      const sels = (t.selecciones || []).filter(keepMatch)
      const prod = sels.reduce((acc, s) => acc * ((Number(s.probabilidad) || 50) / 100), 1)
      return {
        ...t,
        selecciones: sels,
        probConjunta: sels.length > 0 ? Number((prod * 100).toFixed(1)) : 0,
      }
    }
    const nbaEnabled = enabled.has('NBA')
    const sonadorSels = (data.parleySonador?.selecciones || []).filter(keepMatch)
    const sportsInSon = new Set(sonadorSels.map((s) => s.deporte))
    const cintillo =
      sportsInSon.size === 1 && sportsInSon.has('Fútbol')
        ? 'FÚTBOL EUROPEO'
        : sportsInSon.size === 1 && sportsInSon.has('NBA')
          ? 'NBA'
          : 'COMBINADO MULTI-DEPORTE'
    return {
      ...data,
      cartelera: (data.cartelera || []).filter(keepMatch),
      futbol: data.futbol
        ? {
            ...data.futbol,
            dobleSegura: filterTicket(data.futbol.dobleSegura),
            combinada1: filterTicket(data.futbol.combinada1),
            combinada2: filterTicket(data.futbol.combinada2),
            trampa: (data.futbol.trampa || []).filter(keepMatch),
          }
        : data.futbol,
      nba: nbaEnabled
        ? data.nba
        : {
            estadoAnalisis: 'pendiente-6pm',
            mensajePendiente: 'Activá "NBA" en Ajustes → Ligas y competiciones para ver sus análisis.',
            dobleSegura: { titulo: 'Doble Segura · 2 Jugadas', unidades: 0.75, unidadesUnSoloDeporte: 1.5, probConjunta: 0, selecciones: [] },
            combinada1: { titulo: 'Combinada 1 · La Más Segura', unidades: 0.5, unidadesUnSoloDeporte: 1.0, probConjunta: 0, selecciones: [] },
            combinada2: { titulo: 'Combinada 2 · Mejor Pago', unidades: 0.25, unidadesUnSoloDeporte: 0.5, probConjunta: 0, selecciones: [] },
            trampa: [],
          },
      parleySonador: data.parleySonador
        ? { ...data.parleySonador, cintillo, selecciones: sonadorSels }
        : data.parleySonador,
      parleySonadorCombinado: data.parleySonadorCombinado
        ? {
            ...data.parleySonadorCombinado,
            selecciones: (data.parleySonadorCombinado.selecciones || []).filter(keepMatch),
          }
        : data.parleySonadorCombinado,
    }
  }, [data, prefs.enabledLeagues])

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        bankroll={bankroll}
        onBankrollChange={handleBankrollChange}
        onReload={fetchJornada}
        onOpenSettings={() => setSettingsOpen(true)}
        loading={loading}
        actualizadoEn={data?.actualizadoEn}
        activeTab={activeTab}
      />

      <nav className="hidden border-b border-white/8 bg-[#060B17]/40 backdrop-blur-xl md:block">
        <div className="gq-scrollbar mx-auto flex max-w-7xl justify-center gap-1.5 overflow-x-auto px-4 py-2.5 sm:px-6">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            const isSonador = tab.id === 'sonador'
            return (
              <button
                key={tab.id}
                onClick={() => handleSelectTab(tab.id)}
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

      <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 py-3.5 pb-28 sm:px-6 sm:py-5 md:pb-6">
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
              <div className="mb-3.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-center text-[11px] text-slate-400 sm:justify-between sm:text-left">
                <div className="inline-flex min-w-0 items-center gap-1.5">
                  <Info className="h-3 w-3 shrink-0 text-[#38BDF8]/80" />
                  <span className="truncate">{data.cicloActual}</span>
                </div>
                <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono-num text-[10px] text-slate-300 sm:text-[10.5px]">
                  {modoExposicion === 'unico' ? '1 Deporte · 3.35 U' : 'Dividida · 3.60 U'}
                </span>
              </div>
            )}

            <div key={activeTab} className={tabExiting ? 'gq-fade-out' : 'gq-fade-up'}>
              {activeTab === 'cartelera' && (
                <CarteleraTab
                  cartelera={filteredData.cartelera}
                  onSelectMatch={setSelectedMatchId}
                  onLiveCountChange={setLiveCount}
                  onOpenLive={() => handleSelectTab('live')}
                />
              )}
              {activeTab === 'live' && (
                <LiveTab
                  cartelera={filteredData.cartelera}
                  appData={filteredData}
                  onSelectMatch={setSelectedMatchId}
                />
              )}
              {activeTab === 'futbol' && (
                <SportTicketsView
                  title="Fútbol"
                  shortSport="FÚTBOL"
                  icon="⚽"
                  data={filteredData.futbol}
                  bankroll={bankroll}
                  modoExposicion={modoExposicion}
                  showNoteMobile={prefs.showNoteMobile}
                  onSelectMatch={setSelectedMatchId}
                />
              )}
              {activeTab === 'nba' && (
                <SportTicketsView
                  title="NBA (Basket)"
                  shortSport="NBA"
                  icon="🏀"
                  data={filteredData.nba}
                  bankroll={bankroll}
                  modoExposicion={modoExposicion}
                  showNoteMobile={prefs.showNoteMobile}
                  onSelectMatch={setSelectedMatchId}
                />
              )}
              {activeTab === 'sonador' && (
                <ParleySonadorTab
                  sonador={filteredData.parleySonador}
                  sonadorCombinado={filteredData.parleySonadorCombinado}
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
        motion={prefs.motion}
        onClose={() => setSelectedMatchId(null)}
      />

      <AjustesSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        prefs={prefs}
        onPrefsChange={handlePrefsChange}
        onResetPrefs={handleResetPrefs}
        bankroll={bankroll}
        onBankrollChange={handleBankrollChange}
        modoExposicion={modoExposicion}
        onModoChange={handleModoChange}
      />

      <footer className="border-t border-white/8 bg-[#060B17]/30 px-4 py-3 pb-28 text-center text-[11px] text-slate-500 md:pb-3">
        Apex Quant · Unidad base 1% · Solo con fines informativos.
      </footer>

      <MobileNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenSettings={() => setSettingsOpen(true)}
        motion={prefs.motion}
        liveCount={liveCount}
      />
    </div>
  )
}
