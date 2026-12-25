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
  CheckCircle2,
  XCircle,
  MinusCircle,
  ChevronDown,
} from 'lucide-react'
import { formatBs } from '../../utils/format'
import { useCountUp } from '../../hooks/useCountUp'

const FILTERS = ['Todos', 'Fútbol', 'NBA', 'Baseball']

const SPORT_COLORS = {
  Fútbol: '#00C8FF',
  NBA: '#22C55E',
  Baseball: '#F59E0B',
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

const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

function formatAuditDate(raw) {
  const m = String(raw || '').match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return String(raw || '')
  const monthIdx = Number(m[2]) - 1
  return `${Number(m[3])} ${MONTHS_ES[monthIdx] || m[2]} ${m[1]}`
}

function parseAuditStatus(text) {
  const str = String(text || '').trim()
  const lower = str.toLowerCase()
  const fracMatch = str.match(/(\d+\s*\/\s*\d+)/)
  const hasPA = /\bpa\b|pago anticipado/i.test(str)
  const detail = fracMatch ? `${fracMatch[1].replace(/\s+/g, '')}${hasPA ? ' · PA' : ''}` : ''

  if (lower.includes('acertada') || lower.includes('ganada')) {
    return { kind: 'win', label: 'Acertada', detail }
  }
  if (lower.includes('fallada') || lower.includes('perdida')) {
    return { kind: 'loss', label: 'Fallada', detail }
  }
  return { kind: 'neutral', label: str || 'Sin datos', detail: '' }
}

function AuditTicketRow({ label, value }) {
  const info = parseAuditStatus(value)
  const cls =
    info.kind === 'win'
      ? 'border-emerald-400/22 bg-emerald-500/[0.08]'
      : info.kind === 'loss'
        ? 'border-rose-400/22 bg-rose-500/[0.07]'
        : 'border-white/8 bg-white/[0.03]'
  const textCls =
    info.kind === 'win'
      ? 'text-emerald-300'
      : info.kind === 'loss'
        ? 'text-rose-300'
        : 'text-slate-300'

  return (
    <div className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 ${cls}`}>
      <div className="flex min-w-0 items-center gap-2">
        {info.kind === 'win' ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        ) : info.kind === 'loss' ? (
          <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
        ) : (
          <MinusCircle className="h-4 w-4 shrink-0 text-slate-500" />
        )}
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold text-white">{label}</p>
          <p className={`truncate text-[10px] font-medium ${textCls}`}>{info.label}</p>
        </div>
      </div>
      {info.detail && (
        <span className={`font-mono-num shrink-0 rounded-full border border-white/10 bg-black/25 px-2 py-0.5 text-[10.5px] font-bold ${textCls}`}>
          {info.detail}
        </span>
      )}
    </div>
  )
}

export function CalibracionTab({ calibracion, theme = 'dark' }) {
  const isLight = theme === 'light'
  const chartTooltipStyle = isLight
    ? {
        backgroundColor: 'rgba(255, 255, 255, 0.96)',
        border: '1px solid rgba(15, 23, 42, 0.14)',
        borderRadius: '12px',
        color: '#0F172A',
        fontSize: '12px',
        boxShadow: '0 10px 26px rgba(15, 23, 42, 0.14)',
      }
    : tooltipStyle
  const chartTooltipItemStyle = isLight ? { color: '#0F172A', fontWeight: 600 } : tooltipItemStyle
  const chartTooltipLabelStyle = isLight ? { color: '#0284C7', fontWeight: 700, marginBottom: '2px' } : tooltipLabelStyle
  const axisTickColor = isLight ? '#334155' : '#CBD5E1'
  const axisMutedColor = isLight ? '#64748B' : '#94A3B8'
  const gridStroke = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.06)'
  const labelFill = isLight ? '#0F172A' : '#E2E8F0'
  const refLineColor = isLight ? '#0284C7' : '#7DD3FC'
  const legendColor = isLight ? '#334155' : '#CBD5E1'
  const [filtro, setFiltro] = useState('Todos')
  const [openAuditKey, setOpenAuditKey] = useState(null)

  const realesMap = calibracion.estadisticasReales || {}

  const marketData = useMemo(() => {
    const base =
      filtro === 'Todos'
        ? calibracion.aciertoPorMercado
        : calibracion.aciertoPorMercado.filter((m) =>
            filtro === 'Baseball'
              ? m.deporte === 'Baseball' || m.deporte === 'LVBP'
              : m.deporte === filtro,
          )
    return base.map((m) => {
      const depLabel = m.deporte === 'LVBP' ? 'Baseball' : m.deporte
      const esReal = Boolean(
        realesMap[`${depLabel}|${m.mercado}`] || realesMap[`${m.deporte}|${m.mercado}`],
      )
      return {
        ...m,
        deporte: depLabel,
        esReal,
        etiqueta: m.mercado === 'ML' ? `ML (${depLabel})` : m.mercado,
      }
    })
  }, [calibracion.aciertoPorMercado, filtro, realesMap])

  const auditoriasFiltradas = useMemo(() => {
    if (filtro === 'Todos') return calibracion.auditorias
    return calibracion.auditorias.filter((a) => {
      const d = a.deporte.toLowerCase()
      if (filtro === 'Baseball') {
        return d.includes('baseball') || d.includes('lvbp') || d.includes('mlb')
      }
      return d.includes(filtro.toLowerCase())
    })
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
    const uInicial = serie[0]?.unidades || 100
    const uFinal = serie.at(-1)?.unidades || 100
    const roiPct = uInicial > 0 ? ((uFinal - uInicial) / uInicial) * 100 : 0
    const unidadesNetas = uFinal - uInicial

    // Acierto vs Fallo total para el donut
    const aciertosRound = Math.round(aciertosEst)
    const fallosRound = Math.max(0, totalMuestra - aciertosRound)

    // Anti-Escudo calculado desde radarDeportes según filtro activo
    const radarRow = (calibracion.radarDeportes || []).find((r) =>
      String(r.metrica || '').toLowerCase().includes('anti-escudo'),
    )
    let antiEscudoPct = null
    if (radarRow) {
      const getRadarVal = (k) =>
        Number(k === 'Baseball' ? (radarRow.Baseball ?? radarRow.LVBP) : radarRow[k])
      if (filtro !== 'Todos' && Number.isFinite(getRadarVal(filtro))) {
        antiEscudoPct = getRadarVal(filtro)
      } else {
        const vals = ['Fútbol', 'NBA', 'Baseball']
          .map((k) => getRadarVal(k))
          .filter((v) => Number.isFinite(v))
        if (vals.length > 0) {
          antiEscudoPct = vals.reduce((a, b) => a + b, 0) / vals.length
        }
      }
    }

    return {
      totalMuestra,
      aciertoGlobal,
      mejor,
      uInicial,
      uFinal,
      roiPct,
      unidadesNetas,
      aciertosRound,
      fallosRound,
      antiEscudoPct,
    }
  }, [marketData, calibracion.evolucionBankroll, calibracion.radarDeportes, filtro])

  const donutData = useMemo(() => {
    return [
      { name: 'Aciertos', value: kpis.aciertosRound, color: '#22C55E' },
      { name: 'Fallos', value: kpis.fallosRound, color: '#F43F5E' },
    ]
  }, [kpis.aciertosRound, kpis.fallosRound])

  const sportBreakdown = useMemo(() => {
    return ['Fútbol', 'NBA', 'Baseball'].map((dep) => {
      const items = calibracion.aciertoPorMercado.filter((m) =>
        dep === 'Baseball'
          ? m.deporte === 'Baseball' || m.deporte === 'LVBP'
          : m.deporte === dep,
      )
      const muestra = items.reduce((s, m) => s + (m.muestra || 0), 0)
      const acierto =
        muestra > 0
          ? items.reduce((s, m) => s + m.acierto * (m.muestra || 0), 0) / muestra
          : 0
      const realCount = items.filter((m) =>
        Boolean(realesMap[`${dep}|${m.mercado}`] || realesMap[`${m.deporte}|${m.mercado}`]),
      ).length
      const origen =
        items.length === 0
          ? 'sin'
          : realCount === items.length
            ? 'real'
            : realCount === 0
              ? 'base'
              : 'mixto'
      return {
        deporte: dep,
        acierto: Number(acierto.toFixed(1)),
        muestra,
        origen,
        color: SPORT_COLORS[dep],
      }
    })
  }, [calibracion.aciertoPorMercado, realesMap])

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
      calc('sonador', 'Múltiple (0.25 U)', '#9333EA'),
    ]
  }, [calibracion.auditorias])

  const bankrollDeltaSeries = useMemo(() => {
    const serie = calibracion.evolucionBankroll || []
    return serie.map((pt, i) => ({
      fecha: pt.fecha,
      delta: i === 0 ? 0 : Number((pt.unidades - serie[i - 1].unidades).toFixed(2)),
    }))
  }, [calibracion.evolucionBankroll])

  const animAcierto = useCountUp(kpis.aciertoGlobal, 600)
  const animMuestra = useCountUp(kpis.totalMuestra, 520)
  const animUnidades = useCountUp(kpis.unidadesNetas, 620)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold uppercase tracking-wide text-white sm:text-xl">
            Calibración y Métricas de Acierto
          </h2>
          <p className="text-xs text-slate-400">
            Rendimiento por mercado, deporte y boleto.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-white/12 bg-white/5 p-1 backdrop-blur-xl">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFiltro(f)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                filtro === f
                  ? 'bg-[#00C8FF]/22 text-[#7DD3FC] ring-1 ring-[#38BDF8]/35'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* 6 KPIs Resumen */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <div className="gq-card gq-card-hover rounded-2xl border border-[#00C8FF]/40 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Acierto Global
            </span>
            <Target className="h-3.5 w-3.5 text-[#00C8FF]" />
          </div>
          <p className="font-mono-num mt-1 text-2xl font-extrabold text-white">
            {animAcierto.toFixed(1)}%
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
            {Math.round(animMuestra)}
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
          <p className="font-mono-num text-[10px] text-slate-400">
            Base {kpis.uInicial.toFixed(1)} U → {kpis.uFinal.toFixed(1)} U
          </p>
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
            {animUnidades.toFixed(1)} U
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
            {kpis.antiEscudoPct !== null ? `${Math.round(kpis.antiEscudoPct)}%` : '—'}
          </p>
          <p className="text-[10px] text-slate-400">
            {filtro === 'Todos' ? 'Disciplina promedio' : `Disciplina ${filtro}`}
          </p>
        </div>
      </div>

      {/* Fila 1: Donut Acierto Global + Acierto por Nivel de Boleto + Acierto por Deporte */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="gq-card overflow-hidden rounded-[22px]">
          <div className="flex items-center justify-between px-4 pt-4 pb-2.5">
            <h3 className="flex items-center gap-2 text-xs font-bold tracking-tight text-white sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
              <PieChartIcon className="h-3.5 w-3.5 text-emerald-300" />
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
                  contentStyle={chartTooltipStyle}
                  itemStyle={chartTooltipItemStyle}
                  labelStyle={chartTooltipLabelStyle}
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
                {animAcierto.toFixed(1)}%
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {marketData.length > 0 && marketData.every((m) => m.esReal)
                  ? 'Acierto Real'
                  : marketData.some((m) => m.esReal)
                    ? 'Real + Base'
                    : 'Base Histórica'}
              </span>
            </div>
          </div>
          <div
            className={`flex items-center justify-center gap-5 border-t py-2 text-[11px] font-semibold ${
              isLight ? 'border-slate-200 bg-slate-50/90' : 'border-slate-800/80 bg-[#081523]'
            }`}
          >
            <span className={`inline-flex items-center gap-1.5 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`}>
              <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
              {kpis.aciertosRound} Aciertos
            </span>
            <span className={`inline-flex items-center gap-1.5 ${isLight ? 'text-rose-700' : 'text-rose-300'}`}>
              <span className="h-2.5 w-2.5 rounded-full bg-[#F43F5E]" />
              {kpis.fallosRound} Fallos
            </span>
          </div>
        </section>

        <section className="gq-card overflow-hidden rounded-[22px]">
          <div className="flex items-center justify-between px-4 pt-4 pb-2.5">
            <h3 className="flex items-center gap-2 text-xs font-bold tracking-tight text-white sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]" />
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

        <section className="gq-card overflow-hidden rounded-[22px]">
          <div className="flex items-center justify-between px-4 pt-4 pb-2.5">
            <h3 className="flex items-center gap-2 text-xs font-bold tracking-tight text-white sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_#FBBF24]" />
              Acierto por Deporte
            </h3>
            <span className="gq-dark-pill font-mono-num rounded-full px-2 py-0.5 text-[10px] font-bold text-white">
              REAL / BASE
            </span>
          </div>
          <div className="space-y-4 p-4">
            {sportBreakdown.map((sp) => (
              <div key={sp.deporte} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="font-bold text-white">{sp.deporte}</span>
                    {sp.origen === 'real' && (
                      <span className="rounded-full border border-emerald-400/30 bg-emerald-500/12 px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wide text-emerald-300">
                        Real
                      </span>
                    )}
                    {sp.origen === 'base' && (
                      <span className="rounded-full border border-white/15 bg-white/[0.06] px-1.5 py-0.2 text-[9px] font-semibold uppercase tracking-wide text-slate-300">
                        Base
                      </span>
                    )}
                    {sp.origen === 'mixto' && (
                      <span className="rounded-full border border-[#38BDF8]/30 bg-[#00C8FF]/12 px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wide text-[#7DD3FC]">
                        Mixto
                      </span>
                    )}
                  </div>
                  <span className="font-mono-num shrink-0 font-bold text-slate-100">
                    {sp.acierto}%{' '}
                    <span className="text-[10px] font-normal text-slate-400">
                      (n={sp.muestra})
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
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/6 pt-2.5 text-[10px] leading-relaxed text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/12 px-1.5 py-0.2 text-[8.5px] font-bold uppercase text-emerald-300">
                  Real
                </span>
                <span>Picks auditados del sistema</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-1.5 py-0.2 text-[8.5px] font-semibold uppercase text-slate-300">
                  Base
                </span>
                <span>Referencia histórica inicial</span>
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Fila 2: Barras por mercado + Radar */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="gq-card overflow-hidden rounded-[22px]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 pb-2.5">
            <h3 className="flex items-center gap-2 text-xs font-bold tracking-tight text-white sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]" />
              <BarChart3 className="h-3.5 w-3.5 text-[#7DD3FC]" />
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
                <span className="h-2 w-2 rounded-full bg-[#F59E0B] ring-1 ring-white/50" /> Baseball
              </span>
              <span className="inline-flex items-center gap-1 text-slate-100/90">
                <span className="h-0.5 w-3 border-t border-dashed border-white/80" /> Meta 60%
              </span>
            </div>
          </div>

          <div className="h-72 w-full p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={marketData} margin={{ top: 20, right: 8, left: -18, bottom: 4 }}>
                <defs>
                  <linearGradient id="gqBarFutbol" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#0284C7" stopOpacity={0.35} />
                  </linearGradient>
                  <linearGradient id="gqBarNba" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4ADE80" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#16A34A" stopOpacity={0.35} />
                  </linearGradient>
                  <linearGradient id="gqBarLvbp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FBBF24" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#D97706" stopOpacity={0.35} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="etiqueta"
                  interval={0}
                  angle={-28}
                  textAnchor="end"
                  height={48}
                  tick={{ fill: axisTickColor, fontSize: 9 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: axisMutedColor, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <ReferenceLine y={60} stroke={refLineColor} strokeDasharray="4 4" strokeOpacity={0.55} />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  itemStyle={chartTooltipItemStyle}
                  labelStyle={chartTooltipLabelStyle}
                  cursor={{ fill: isLight ? 'rgba(15, 23, 42, 0.04)' : 'rgba(255, 255, 255, 0.04)' }}
                  formatter={(v, _, props) => [
                    `${v}% · ${props.payload.esReal ? 'Real' : 'Base'} (n=${props.payload.muestra})`,
                    props.payload.deporte,
                  ]}
                />
                <Bar dataKey="acierto" radius={[8, 8, 2, 2]} maxBarSize={34} isAnimationActive={false}>
                  {marketData.map((entry, idx) => (
                    <Cell
                      key={`cell-${idx}`}
                      fill={
                        entry.deporte === 'Fútbol'
                          ? 'url(#gqBarFutbol)'
                          : entry.deporte === 'NBA'
                            ? 'url(#gqBarNba)'
                            : 'url(#gqBarLvbp)'
                      }
                    />
                  ))}
                  <LabelList
                    dataKey="acierto"
                    position="top"
                    formatter={(v) => `${v}%`}
                    style={{ fill: labelFill, fontSize: 9.5, fontWeight: 700 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="border-t border-white/6 px-3 pb-3 pt-2.5 sm:px-4">
            <p className="mb-2 text-[10px] text-slate-400">
              <span className="font-semibold text-emerald-300">REAL</span> = auditados ·{' '}
              <span className="font-semibold text-slate-300">BASE</span> = histórico inicial ·{' '}
              <span className="font-mono-num">n</span> = jugadas
            </p>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {marketData.map((m) => (
                <div
                  key={`${m.deporte}-${m.mercado}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/7 bg-white/[0.025] px-2.5 py-1.5 text-[11px]"
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: SPORT_COLORS[m.deporte] || '#38BDF8' }}
                    />
                    <span className="truncate font-semibold text-slate-100">{m.etiqueta}</span>
                    <span
                      className={`shrink-0 rounded-full border px-1.5 py-0.2 text-[8.5px] font-bold uppercase tracking-wide ${
                        m.esReal
                          ? 'border-emerald-400/30 bg-emerald-500/12 text-emerald-300'
                          : 'border-white/15 bg-white/[0.06] text-slate-300'
                      }`}
                    >
                      {m.esReal ? 'Real' : 'Base'}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 font-mono-num">
                    <span className="text-[10px] text-slate-400">n={m.muestra}</span>
                    <span className="w-8 text-right font-bold text-white">{m.acierto}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="gq-card overflow-hidden rounded-[22px]">
          <div className="flex items-center justify-between px-4 pt-4 pb-2.5">
            <h3 className="flex items-center gap-2 text-xs font-bold tracking-tight text-white sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
              <Activity className="h-3.5 w-3.5 text-emerald-300" />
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
                <PolarGrid stroke={isLight ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.22)'} />
                <PolarAngleAxis
                  dataKey="metrica"
                  tick={{ fill: labelFill, fontSize: 10.5, fontWeight: 600 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={{ fill: '#64748B', fontSize: 9 }}
                  tickCount={4}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  itemStyle={chartTooltipItemStyle}
                  labelStyle={chartTooltipLabelStyle}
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
                {(filtro === 'Todos' || filtro === 'Baseball') && (
                  <Radar
                    name="Baseball"
                    dataKey="LVBP"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    fill="#F59E0B"
                    fillOpacity={0.16}
                    dot={{ r: 3, fill: '#F59E0B' }}
                  />
                )}
                <Legend wrapperStyle={{ fontSize: '11px', color: legendColor }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Fila 3: Rendimiento Acumulado (U) + Variación por Jornada (U) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="gq-card overflow-hidden rounded-[22px] lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 pb-2.5">
            <h3 className="flex items-center gap-2 text-xs font-bold tracking-tight text-white sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-purple-400 shadow-[0_0_8px_#C084FC]" />
              <TrendingUp className="h-3.5 w-3.5 text-purple-300" />
              Rendimiento Acumulado (U)
            </h3>
            <span className="gq-dark-pill font-mono-num rounded-full px-3 py-0.5 text-[11px] font-extrabold text-white">
              Cierre: {kpis.uFinal.toFixed(1)} U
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
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.34} />
                    <stop offset="65%" stopColor="#818CF8" stopOpacity={0.1} />
                    <stop offset="100%" stopColor="#38BDF8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="fecha"
                  tick={{ fill: axisTickColor, fontSize: 10 }}
                  axisLine={{ stroke: isLight ? 'rgba(15,23,42,0.14)' : 'rgba(148,163,184,0.22)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: axisMutedColor, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  domain={['dataMin - 2', 'dataMax + 2']}
                  tickFormatter={(v) => `${Number(v).toFixed(0)} U`}
                />
                {kpis.uInicial > 0 && (
                  <ReferenceLine
                    y={kpis.uInicial}
                    stroke={axisMutedColor}
                    strokeDasharray="4 4"
                    label={{
                      value: `Inicio ${kpis.uInicial.toFixed(0)} U`,
                      position: 'insideBottomRight',
                      fill: axisMutedColor,
                      fontSize: 10,
                    }}
                  />
                )}
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  itemStyle={chartTooltipItemStyle}
                  labelStyle={chartTooltipLabelStyle}
                  formatter={(v) => [
                    `${Number(v).toFixed(2)} U`,
                    'Acumulado',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="unidades"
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

        <section className="gq-card overflow-hidden rounded-[22px]">
          <div className="flex items-center justify-between px-4 pt-4 pb-2.5">
            <h3 className="flex items-center gap-2 text-xs font-bold tracking-tight text-white sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]" />
              Variación por Jornada (U)
            </h3>
            <span className="gq-dark-pill font-mono-num rounded-full px-2 py-0.5 text-[10px] font-bold text-white">
              DELTA
            </span>
          </div>
          <div className="h-64 w-full p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bankrollDeltaSeries} margin={{ top: 14, right: 6, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="gqDeltaPos" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4ADE80" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#16A34A" stopOpacity={0.35} />
                  </linearGradient>
                  <linearGradient id="gqDeltaNeg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FB7185" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#E11D48" stopOpacity={0.35} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="fecha"
                  tick={{ fill: axisTickColor, fontSize: 10 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: axisMutedColor, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ReferenceLine y={0} stroke={isLight ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.18)'} />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  itemStyle={chartTooltipItemStyle}
                  labelStyle={chartTooltipLabelStyle}
                  formatter={(v) => [`${Number(v) >= 0 ? '+' : ''}${v} U`, 'Cambio']}
                />
                <Bar dataKey="delta" radius={[6, 6, 2, 2]} maxBarSize={28} isAnimationActive={false}>
                  {bankrollDeltaSeries.map((entry, i) => (
                    <Cell
                      key={`d-${i}`}
                      fill={entry.delta >= 0 ? 'url(#gqDeltaPos)' : 'url(#gqDeltaNeg)'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Historial de auditorías (Minimal Glass, escaneable y desplegable) */}
      <section className="gq-card overflow-hidden rounded-[22px]">
        <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#38BDF8] shadow-[0_0_10px_#38BDF8]" />
            <div className="min-w-0">
              <h3 className="truncate text-[13.5px] font-bold tracking-tight text-white sm:text-base">
                Historial de auditorías
              </h3>
              <p className="truncate text-[10.5px] text-slate-400">
                Toca una fecha para ver el detalle
              </p>
            </div>
          </div>
          <span className="gq-dark-pill font-mono-num shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-slate-200">
            {auditoriasFiltradas.length} {auditoriasFiltradas.length === 1 ? 'día' : 'días'}
          </span>
        </div>

        <div className="space-y-2 px-3 pb-3.5 sm:px-4">
          {auditoriasFiltradas.length === 0 ? (
            <p className="rounded-2xl border border-white/8 bg-white/[0.025] px-4 py-8 text-center text-xs text-slate-400">
              Sin auditorías registradas para este filtro.
            </p>
          ) : (
            auditoriasFiltradas.map((a, idx) => {
              const key = `${a.fecha}-${a.deporte}-${idx}`
              const isOpen = openAuditKey === null ? idx === 0 : openAuditKey === key
              const tickets = [
                { label: 'Doble Segura', value: a.dobleSegura },
                { label: 'Combinada 1', value: a.combinada1 },
                { label: 'Combinada 2', value: a.combinada2 },
                { label: 'Múltiple', value: a.sonador },
              ]
              const statuses = tickets.map((t) => parseAuditStatus(t.value).kind)
              const wins = statuses.filter((s) => s === 'win').length
              const played = statuses.filter((s) => s === 'win' || s === 'loss').length
              const scorePct = played > 0 ? Math.round((wins / played) * 100) : null
              const scoreCls =
                scorePct === null
                  ? 'border-white/12 bg-white/6 text-slate-300'
                  : scorePct >= 60
                    ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                    : scorePct >= 40
                      ? 'border-amber-400/30 bg-amber-500/15 text-amber-300'
                      : 'border-rose-400/30 bg-rose-500/15 text-rose-300'

              return (
                <article
                  key={key}
                  className="overflow-hidden rounded-2xl border border-white/8 bg-white/[0.03] transition hover:border-white/14"
                >
                  <button
                    type="button"
                    onClick={() => setOpenAuditKey(isOpen ? '__none__' : key)}
                    className="flex w-full items-center justify-between gap-2.5 px-3.5 py-3 text-left"
                    aria-expanded={isOpen}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="font-mono-num text-[13px] font-bold text-white whitespace-nowrap">
                        {formatAuditDate(a.fecha)}
                      </span>
                      <span className="truncate rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                        {a.deporte}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {played > 0 && (
                        <span className={`font-mono-num inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${scoreCls}`}>
                          {wins}/{played}
                        </span>
                      )}
                      <ChevronDown
                        className={`h-4 w-4 text-slate-400 transition-transform duration-300 ${
                          isOpen ? 'rotate-180 text-white' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="gq-fade-up space-y-2.5 border-t border-white/6 bg-black/15 px-3.5 py-3">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {tickets.map((item) => (
                          <AuditTicketRow key={item.label} label={item.label} value={item.value} />
                        ))}
                      </div>

                      {a.ajuste && (
                        <div className="flex items-start gap-2.5 rounded-2xl border border-white/8 bg-white/[0.035] px-3 py-2.5">
                          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              Qué aprendió el modelo
                            </p>
                            <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-200">
                              {a.ajuste}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              )
            })
          )}
        </div>
      </section>
    </div>
  )
}
