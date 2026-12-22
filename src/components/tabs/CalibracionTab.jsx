import React, { useState, useMemo } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  LabelList,
  ReferenceLine,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Legend,
} from 'recharts'
import {
  BarChart3,
  Activity,
  ClipboardCheck,
  TrendingUp,
  Target,
  Award,
  Layers,
  ShieldCheck,
  PieChart as PieChartIcon,
  Gauge,
  Lightbulb,
} from 'lucide-react'
import { formatBs } from '../../utils/format'

const FILTERS = ['Todos', 'Fútbol', 'NBA', 'LVBP']

const SPORT_COLORS = {
  Fútbol: '#00C8FF',
  NBA: '#22C55E',
  LVBP: '#F59E0B',
}

const tooltipStyle = {
  backgroundColor: '#07131F',
  border: '1px solid rgba(0, 200, 255, 0.45)',
  borderRadius: '12px',
  color: '#F1F5F9',
  fontSize: '12px',
  boxShadow: '0 10px 28px rgba(0,0,0,0.48)',
}

const tooltipItemStyle = { color: '#F1F5F9', fontWeight: 600 }
const tooltipLabelStyle = { color: '#38BDF8', fontWeight: 700, marginBottom: '2px' }

function AuditBadge({ text }) {
  const lower = String(text || '').toLowerCase()
  const isWin = lower.includes('acertada')
  const isLoss = lower.includes('fallada')
  if (isWin) {
    return (
      <span className="inline-flex rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
        {text}
      </span>
    )
  }
  if (isLoss) {
    return (
      <span className="inline-flex rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 font-semibold text-rose-300">
        {text}
      </span>
    )
  }
  return <span className="text-slate-300">{text}</span>
}

export function CalibracionTab({ calibracion }) {
  const [filtro, setFiltro] = useState('Todos')

  const marketData = useMemo(() => {
    const base =
      filtro === 'Todos'
        ? calibracion.aciertoPorMercado
        : calibracion.aciertoPorMercado.filter((m) => m.deporte === filtro)
    return base.map((m) => ({
      ...m,
      etiqueta: m.mercado === 'ML' ? `ML (${m.deporte})` : m.mercado,
    }))
  }, [calibracion.aciertoPorMercado, filtro])

  const auditoriasFiltradas = useMemo(() => {
    if (filtro === 'Todos') return calibracion.auditorias
    return calibracion.auditorias.filter((a) =>
      a.deporte.toLowerCase().includes(filtro.toLowerCase()),
    )
  }, [calibracion.auditorias, filtro])

  const kpis = useMemo(() => {
    const totalMuestra = marketData.reduce((s, m) => s + (m.muestra || 0), 0)
    const aciertosEst = marketData.reduce(
      (s, m) => s + (m.acierto / 100) * (m.muestra || 0),
      0,
    )
    const aciertoGlobal = totalMuestra > 0 ? (aciertosEst / totalMuestra) * 100 : 0
    const mejor = marketData.reduce(
      (best, m) => (!best || m.acierto > best.acierto ? m : best),
      null,
    )
    const serie = calibracion.evolucionBankroll || []
    const inicial = serie[0]?.bankroll || 0
    const final = serie.at(-1)?.bankroll || 0
    const roiPct = inicial > 0 ? ((final - inicial) / inicial) * 100 : 0
    const uInicial = serie[0]?.unidades || 100
    const uFinal = serie.at(-1)?.unidades || 100
    const unidadesNetas = uFinal - uInicial

    const aciertosRound = Math.round(aciertosEst)
    const fallosRound = Math.max(0, totalMuestra - aciertosRound)

    return {
      totalMuestra,
      aciertoGlobal,
      mejor,
      inicial,
      final,
      roiPct,
      unidadesNetas,
      aciertosRound,
      fallosRound,
    }
  }, [marketData, calibracion.evolucionBankroll])

  const donutData = useMemo(() => {
    return [
      { name: 'Aciertos', value: kpis.aciertosRound, color: '#22C55E' },
      { name: 'Fallos', value: kpis.fallosRound, color: '#F43F5E' },
    ]
  }, [kpis.aciertosRound, kpis.fallosRound])

  const sportBreakdown = useMemo(() => {
    return ['Fútbol', 'NBA', 'LVBP'].map((dep) => {
      const items = calibracion.aciertoPorMercado.filter((m) => m.deporte === dep)
      const muestra = items.reduce((s, m) => s + (m.muestra || 0), 0)
      const acierto =
        muestra > 0
          ? items.reduce((s, m) => s + m.acierto * (m.muestra || 0), 0) / muestra
          : 0
      return {
        deporte: dep,
        acierto: Number(acierto.toFixed(1)),
        muestra,
        color: SPORT_COLORS[dep],
      }
    })
  }, [calibracion.aciertoPorMercado])

  const ticketRates = useMemo(() => {
    const auds = calibracion.auditorias || []
    const calc = (key, label, color) => {
      if (auds.length === 0) return { label, pct: 0, wins: 0, total: 0, color }
      const wins = auds.filter((a) => String(a[key] || '').toLowerCase().includes('acertada')).length
      return {
        label,
        pct: Math.round((wins / auds.length) * 100),
        wins,
        total: auds.length,
        color,
      }
    }
    return [
      calc('dobleSegura', 'Doble Segura (Base)', '#00C8FF'),
      calc('combinada1', 'Combinada 1 · La Más Segura', '#22C55E'),
      calc('combinada2', 'Combinada 2 · Mejor Pago', '#F59E0B'),
      calc('sonador', 'Parley Soñador (0.25 U)', '#9333EA'),
    ]
  }, [calibracion.auditorias])

  const bankrollDeltaSeries = useMemo(() => {
    const serie = calibracion.evolucionBankroll || []
    return serie.map((pt, i) => ({
      fecha: pt.fecha,
      delta: i === 0 ? 0 : Number((pt.unidades - serie[i - 1].unidades).toFixed(2)),
    }))
  }, [calibracion.evolucionBankroll])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold uppercase tracking-wide text-white sm:text-xl">
            Calibración y Métricas de Acierto
          </h2>
          <p className="text-xs text-slate-400">
            Porcentajes reales por mercado, deporte y boleto, más evolución de banca.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-700/80 bg-[#0E1F30] p-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFiltro(f)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                filtro === f
                  ? 'bg-[#00C8FF] text-[#07131F]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* 6 KPIs Resumen */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="gq-card gq-card-hover rounded-2xl border border-[#00C8FF]/40 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Acierto Global
            </span>
            <Target className="h-3.5 w-3.5 text-[#00C8FF]" />
          </div>
          <p className="font-mono-num mt-1 text-2xl font-extrabold text-white">
            {kpis.aciertoGlobal.toFixed(1)}%
          </p>
          <p className="text-[10px] text-slate-400">Meta: ≥ 60%</p>
        </div>

        <div className="gq-card gq-card-hover rounded-2xl border border-[#22C55E]/40 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Mejor Mercado
            </span>
            <Award className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <p className="font-mono-num mt-1 text-2xl font-extrabold text-emerald-400">
            {kpis.mejor ? `${kpis.mejor.acierto}%` : '—'}
          </p>
          <p className="truncate text-[10px] text-slate-400">
            {kpis.mejor ? `${kpis.mejor.etiqueta}` : 'Sin datos'}
          </p>
        </div>

        <div className="gq-card gq-card-hover rounded-2xl border border-[#F59E0B]/40 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Jugadas
            </span>
            <Layers className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <p className="font-mono-num mt-1 text-2xl font-extrabold text-white">
            {kpis.totalMuestra}
          </p>
          <p className="text-[10px] text-slate-400">
            {kpis.aciertosRound}G · {kpis.fallosRound}P ({filtro})
          </p>
        </div>

        <div className="gq-card gq-card-hover rounded-2xl border border-[#7C3AED]/45 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Crecimiento
            </span>
            <TrendingUp className="h-3.5 w-3.5 text-purple-300" />
          </div>
          <p
            className={`font-mono-num mt-1 text-2xl font-extrabold ${
              kpis.roiPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {kpis.roiPct >= 0 ? '+' : ''}
            {kpis.roiPct.toFixed(1)}%
          </p>
          <p className="font-mono-num text-[10px] text-slate-400">{formatBs(kpis.final)}</p>
        </div>

        <div className="gq-card gq-card-hover rounded-2xl border border-[#00C8FF]/35 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Unidades Netas
            </span>
            <Gauge className="h-3.5 w-3.5 text-[#38BDF8]" />
          </div>
          <p
            className={`font-mono-num mt-1 text-2xl font-extrabold ${
              kpis.unidadesNetas >= 0 ? 'text-[#38BDF8]' : 'text-rose-400'
            }`}
          >
            {kpis.unidadesNetas >= 0 ? '+' : ''}
            {kpis.unidadesNetas.toFixed(1)} U
          </p>
          <p className="text-[10px] text-slate-400">Beneficio acumulado</p>
        </div>

        <div className="gq-card gq-card-hover rounded-2xl border border-emerald-500/35 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Anti-Escudo
            </span>
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <p className="font-mono-num mt-1 text-2xl font-extrabold text-emerald-300">
            85%
          </p>
          <p className="text-[10px] text-slate-400">Disciplina promedio</p>
        </div>
      </div>

      {/* Fila 1: Donut Acierto Global + Acierto por Nivel de Boleto + Acierto por Deporte */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="gq-card overflow-hidden rounded-2xl border border-[#22C55E]/45">
          <div className="flex items-center justify-between bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#16A34A] px-4 py-2.5">
            <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-white">
              <PieChartIcon className="h-4 w-4" />
              Aciertos vs Fallos
            </h3>
            <span className="gq-dark-pill font-mono-num rounded-full px-2 py-0.5 text-[10px] font-bold text-white">
              {filtro}
            </span>
          </div>
          <div className="relative flex h-60 items-center justify-center p-3">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={tooltipItemStyle}
                  labelStyle={tooltipLabelStyle}
                />
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="62%"
                  outerRadius="86%"
                  paddingAngle={3}
                  stroke="none"
                  animationDuration={850}
                >
                  {donutData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-num text-3xl font-extrabold text-white">
                {kpis.aciertoGlobal.toFixed(1)}%
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Acierto Real
              </span>
            </div>
          </div>
          <div className="flex items-center justify-center gap-5 border-t border-slate-800/80 bg-[#081523] py-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
              {kpis.aciertosRound} Aciertos
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-300">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F43F5E]" />
              {kpis.fallosRound} Fallos
            </span>
          </div>
        </section>

        <section className="gq-card overflow-hidden rounded-2xl border border-[#00C8FF]/45">
          <div className="flex items-center justify-between bg-gradient-to-r from-[#0284C7] via-[#00B4FF] to-[#0369A1] px-4 py-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-white">
              % de Acierto por Boleto
            </h3>
            <span className="gq-dark-pill font-mono-num rounded-full px-2 py-0.5 text-[10px] font-bold text-white">
              {calibracion.auditorias?.length || 0} días
            </span>
          </div>
          <div className="space-y-4 p-4">
            {ticketRates.map((t) => (
              <div key={t.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">{t.label}</span>
                  <span className="font-mono-num font-bold text-white">
                    {t.pct}%{' '}
                    <span className="text-[10px] font-normal text-slate-400">
                      ({t.wins}/{t.total})
                    </span>
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="gq-bar-grow h-full rounded-full"
                    style={{
                      width: `${Math.max(4, t.pct)}%`,
                      backgroundColor: t.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="gq-card overflow-hidden rounded-2xl border border-[#F59E0B]/50">
          <div className="flex items-center justify-between bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#F59E0B] px-4 py-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#07131F]">
              Acierto por Deporte
            </h3>
            <span className="gq-dark-pill font-mono-num rounded-full px-2 py-0.5 text-[10px] font-bold text-white">
              HISTÓRICO
            </span>
          </div>
          <div className="space-y-4 p-4">
            {sportBreakdown.map((sp) => (
              <div key={sp.deporte} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">{sp.deporte}</span>
                  <span className="font-mono-num font-bold text-slate-100">
                    {sp.acierto}%{' '}
                    <span className="text-[10px] font-normal text-slate-400">
                      ({sp.muestra} jugadas)
                    </span>
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="gq-bar-grow h-full rounded-full"
                    style={{
                      width: `${Math.max(4, sp.acierto)}%`,
                      backgroundColor: sp.color,
                    }}
                  />
                </div>
              </div>
            ))}
            <p className="rounded-xl border border-slate-800 bg-[#081523] px-3 py-2 text-[10.5px] text-slate-400">
              Cálculo ponderado según el volumen real de selecciones auditadas en cada deporte.
            </p>
          </div>
        </section>
      </div>

      {/* Fila 2: Barras por mercado + Radar */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="gq-card overflow-hidden rounded-2xl border border-[#0284C7]/45">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#0369A1] px-4 py-2.5">
            <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-white sm:text-sm">
              <BarChart3 className="h-4 w-4" />
              Acierto por Mercado (%)
            </h3>
            <div className="flex items-center gap-2.5 text-[10px] font-bold text-white/95">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#00C8FF] ring-1 ring-white/50" /> Fútbol
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#22C55E] ring-1 ring-white/50" /> NBA
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#F59E0B] ring-1 ring-white/50" /> LVBP
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-slate-100/90">
                <span className="h-0.5 w-3 border-t border-dashed border-white/80" /> Meta 60%
              </span>
            </div>
          </div>

          <div className="h-72 w-full p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={marketData} margin={{ top: 20, right: 8, left: -18, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis
                  dataKey="etiqueta"
                  interval={0}
                  angle={-28}
                  textAnchor="end"
                  height={48}
                  tick={{ fill: '#CBD5E1', fontSize: 9 }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.22)' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <ReferenceLine y={60} stroke="#CBD5E1" strokeDasharray="4 4" strokeOpacity={0.7} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={tooltipItemStyle}
                  labelStyle={tooltipLabelStyle}
                  cursor={{ fill: 'rgba(0, 200, 255, 0.06)' }}
                  formatter={(v, _, props) => [
                    `${v}% (${props.payload.muestra} jugadas)`,
                    props.payload.deporte,
                  ]}
                />
                <Bar dataKey="acierto" radius={[7, 7, 0, 0]} maxBarSize={36} isAnimationActive={false}>
                  {marketData.map((entry, idx) => (
                    <Cell
                      key={`cell-${idx}`}
                      fill={SPORT_COLORS[entry.deporte] || '#00C8FF'}
                    />
                  ))}
                  <LabelList
                    dataKey="acierto"
                    position="top"
                    formatter={(v) => `${v}%`}
                    style={{ fill: '#E2E8F0', fontSize: 9.5, fontWeight: 700 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="gq-card overflow-hidden rounded-2xl border border-[#22C55E]/45">
          <div className="flex items-center justify-between bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#16A34A] px-4 py-2.5">
            <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-white sm:text-sm">
              <Activity className="h-4 w-4" />
              Fortaleza por Deporte (Radar)
            </h3>
            <span className="gq-dark-pill shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white">
              ESCALA 0–100
            </span>
          </div>

          <div className="h-80 w-full p-3">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart
                data={calibracion.radarDeportes}
                outerRadius="56%"
                cy="50%"
                margin={{ top: 18, right: 16, bottom: 8, left: 16 }}
              >
                <PolarGrid stroke="rgba(148,163,184,0.22)" />
                <PolarAngleAxis
                  dataKey="metrica"
                  tick={{ fill: '#E2E8F0', fontSize: 10.5, fontWeight: 600 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={{ fill: '#64748B', fontSize: 9 }}
                  tickCount={4}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={tooltipItemStyle}
                  labelStyle={tooltipLabelStyle}
                />
                {(filtro === 'Todos' || filtro === 'Fútbol') && (
                  <Radar
                    name="Fútbol"
                    dataKey="Fútbol"
                    stroke="#00C8FF"
                    strokeWidth={2}
                    fill="#00C8FF"
                    fillOpacity={0.22}
                    dot={{ r: 3, fill: '#00C8FF' }}
                  />
                )}
                {(filtro === 'Todos' || filtro === 'NBA') && (
                  <Radar
                    name="NBA"
                    dataKey="NBA"
                    stroke="#22C55E"
                    strokeWidth={2}
                    fill="#22C55E"
                    fillOpacity={0.18}
                    dot={{ r: 3, fill: '#22C55E' }}
                  />
                )}
                {(filtro === 'Todos' || filtro === 'LVBP') && (
                  <Radar
                    name="LVBP"
                    dataKey="LVBP"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    fill="#F59E0B"
                    fillOpacity={0.16}
                    dot={{ r: 3, fill: '#F59E0B' }}
                  />
                )}
                <Legend wrapperStyle={{ fontSize: '11px', color: '#CBD5E1' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Fila 3: Evolución Bankroll + Variación por Jornada (U) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="gq-card overflow-hidden rounded-2xl border border-[#7C3AED]/50 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#7C3AED] via-[#8B5CF6] to-[#9333EA] px-4 py-2.5">
            <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-white sm:text-sm">
              <TrendingUp className="h-4 w-4" />
              Evolución del Bankroll (Bs)
            </h3>
            <span className="gq-dark-pill font-mono-num rounded-full px-3 py-0.5 text-[11px] font-extrabold text-white">
              Cierre: {formatBs(kpis.final)}
            </span>
          </div>

          <div className="h-64 w-full p-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={calibracion.evolucionBankroll}
                margin={{ top: 12, right: 16, left: 4, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gqBankrollGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00C8FF" stopOpacity={0.44} />
                    <stop offset="95%" stopColor="#00C8FF" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis
                  dataKey="fecha"
                  tick={{ fill: '#CBD5E1', fontSize: 10 }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.22)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  domain={['dataMin - 250', 'dataMax + 250']}
                  tickFormatter={(v) => `${(v / 1000).toFixed(1)}k`}
                />
                {kpis.inicial > 0 && (
                  <ReferenceLine
                    y={kpis.inicial}
                    stroke="#94A3B8"
                    strokeDasharray="4 4"
                    label={{
                      value: `Inicio ${formatBs(kpis.inicial)}`,
                      position: 'insideBottomRight',
                      fill: '#94A3B8',
                      fontSize: 10,
                    }}
                  />
                )}
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={tooltipItemStyle}
                  labelStyle={tooltipLabelStyle}
                  formatter={(v, _, props) => [
                    `${formatBs(Number(v))} (${props.payload.unidades?.toFixed?.(1) ?? '—'} U)`,
                    'Bankroll',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="bankroll"
                  stroke="#00C8FF"
                  strokeWidth={2.8}
                  fillOpacity={1}
                  fill="url(#gqBankrollGrad)"
                  dot={{ r: 3.5, fill: '#00C8FF', stroke: '#07131F', strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: '#67E8F9', stroke: '#00C8FF', strokeWidth: 2 }}
                  animationDuration={900}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="gq-card overflow-hidden rounded-2xl border border-[#00C8FF]/45">
          <div className="flex items-center justify-between bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#0369A1] px-4 py-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-white">
              Variación por Jornada (U)
            </h3>
            <span className="gq-dark-pill font-mono-num rounded-full px-2 py-0.5 text-[10px] font-bold text-white">
              DELTA
            </span>
          </div>
          <div className="h-64 w-full p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bankrollDeltaSeries} margin={{ top: 14, right: 6, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis
                  dataKey="fecha"
                  tick={{ fill: '#CBD5E1', fontSize: 10 }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.22)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ReferenceLine y={0} stroke="#64748B" />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={tooltipItemStyle}
                  labelStyle={tooltipLabelStyle}
                  formatter={(v) => [`${Number(v) >= 0 ? '+' : ''}${v} U`, 'Cambio']}
                />
                <Bar dataKey="delta" radius={[5, 5, 0, 0]} maxBarSize={30} animationDuration={850}>
                  {bankrollDeltaSeries.map((entry, i) => (
                    <Cell
                      key={`d-${i}`}
                      fill={entry.delta >= 0 ? '#22C55E' : '#F43F5E'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Historial de auditorías */}
      <section className="gq-card overflow-hidden rounded-2xl border border-slate-700/60">
        <div className="flex items-center justify-between gap-2 border-b border-slate-700/60 bg-[#0E1F30]/90 px-4 py-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4.5 w-4.5 text-[#00C8FF] shrink-0" />
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
              Historial de Auditorías Post-Jornada
            </h3>
          </div>
          <span className="gq-dark-pill font-mono-num shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-slate-200">
            {auditoriasFiltradas.length} {auditoriasFiltradas.length === 1 ? 'día' : 'días'}
          </span>
        </div>

        <div className="divide-y divide-slate-800/80">
          {auditoriasFiltradas.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-400">
              Sin auditorías registradas para este filtro.
            </p>
          ) : (
            auditoriasFiltradas.map((a) => (
              <article key={a.fecha} className="space-y-3 p-4 transition hover:bg-slate-800/25">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-sm font-extrabold text-white">
                      {a.fecha}
                    </span>
                    <span className="rounded-full border border-slate-700/80 bg-[#0A1624] px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-300">
                      {a.deporte}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { label: 'Doble Segura', value: a.dobleSegura },
                    { label: 'Combinada 1', value: a.combinada1 },
                    { label: 'Combinada 2', value: a.combinada2 },
                    { label: 'Soñador', value: a.sonador },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex flex-col gap-1 rounded-xl border border-slate-800/90 bg-[#091522]/80 px-2.5 py-2"
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        {item.label}
                      </span>
                      <div>
                        <AuditBadge text={item.value} />
                      </div>
                    </div>
                  ))}
                </div>

                {a.ajuste && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#00C8FF]/25 bg-[#00C8FF]/8 px-3.5 py-2.5">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                    <div className="min-w-0">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#38BDF8]">
                        Ajuste aplicado
                      </span>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-200">
                        {a.ajuste}
                      </p>
                    </div>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
