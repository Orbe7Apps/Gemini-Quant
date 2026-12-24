import React, { useEffect, useState } from 'react'
import {
  Calendar,
  Radio,
  Dribbble,
  Sparkles,
  CheckCheck,
  BarChart3,
  BookOpen,
  CalendarClock,
  Sliders,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react'
import { SoccerBallIcon } from './Icons'

export const ONBOARDING_STORAGE_KEY = 'aq_onboarding_done_v1'

const TOUR_STEPS = [
  {
    id: 'cartelera',
    tab: 'cartelera',
    icon: Calendar,
    title: 'Cartelera (VET)',
    badge: 'Inicio',
    desc: 'Todos los partidos del día en hora de Venezuela, con buscador por equipo, ciudad o liga, y filtro de partidos en vivo o pre-partido. Toca cualquiera para abrir su análisis completo.',
  },
  {
    id: 'live',
    tab: 'live',
    icon: Radio,
    title: 'Apuestas Live',
    badge: 'Tiempo real',
    desc: 'Seguimiento automático cada 30 segundos para los juegos en curso, con señales detectadas al instante según el marcador y las estadísticas.',
  },
  {
    id: 'futbol',
    tab: 'futbol',
    icon: SoccerBallIcon,
    title: 'Fútbol',
    badge: 'Boletos',
    desc: 'Selecciones organizadas en Doble Segura, Combinada 1 y Combinada 2, además del bloque de partidos marcados como Trampa para evitar.',
  },
  {
    id: 'nba',
    tab: 'nba',
    icon: Dribbble,
    title: 'Basket (NBA)',
    badge: 'Boletos',
    desc: 'Pronósticos de la jornada NBA con el mismo desglose por nivel de riesgo, control de descansos B2B y reporte de lesiones.',
  },
  {
    id: 'sonador',
    tab: 'sonador',
    icon: Sparkles,
    title: 'Múltiple y SGP',
    badge: 'Alto pago',
    desc: 'Alterna entre el boleto Múltiple estándar (1 jugada por juego) y el SGP (varias patas correlacionadas del mismo partido) con tope estricto de banca.',
  },
  {
    id: 'resultados',
    tab: 'resultados',
    icon: CheckCheck,
    title: 'Resultados',
    badge: 'Verificación',
    desc: 'Consulta los boletos de días anteriores validados contra marcadores oficiales de ESPN para ver al instante qué se dio y qué no.',
  },
  {
    id: 'calibracion',
    tab: 'calibracion',
    icon: BarChart3,
    title: 'Calibración',
    badge: 'Métricas',
    desc: 'Mide el acierto global, por deporte, por mercado y por boleto, junto al historial de auditorías y lo que el modelo aprende tras cada jornada.',
  },
  {
    id: 'siglas',
    tab: 'siglas',
    icon: BookOpen,
    title: 'Siglas',
    badge: 'Glosario',
    desc: 'Guía rápida con el significado y ejemplos de cada término usado en los boletos (1X, X2, DNB, 1H, ML, BTTS y más).',
  },
  {
    id: 'agenda',
    tab: 'agenda',
    icon: CalendarClock,
    title: 'Agenda',
    badge: 'Ciclos VET',
    desc: 'Revisa los horarios de actualización automática del día y el checklist Anti-Escudo aplicado antes de publicar cada pronóstico.',
  },
  {
    id: 'ajustes',
    tab: null,
    icon: Sliders,
    title: 'Ajustes',
    badge: 'Personaliza',
    desc: 'Desde el ícono de ajustes arriba a la derecha puedes cambiar entre modo claro y oscuro, color principal, tipografía, ligas visibles o volver a ver esta guía.',
  },
]

export function OnboardingTour({ open, onClose, onSelectTab, motion = 'suave' }) {
  const [stepIdx, setStepIdx] = useState(0)
  const [closing, setClosing] = useState(false)

  const step = TOUR_STEPS[stepIdx]
  const isFirst = stepIdx === 0
  const isLast = stepIdx === TOUR_STEPS.length - 1
  const progressPct = ((stepIdx + 1) / TOUR_STEPS.length) * 100
  const closeMs = motion === 'reducida' ? 20 : motion === 'rapida' ? 140 : 220

  useEffect(() => {
    if (!open) return
    setStepIdx(0)
    setClosing(false)
  }, [open])

  useEffect(() => {
    if (!open || !step?.tab) return
    onSelectTab?.(step.tab)
  }, [open, step, onSelectTab])

  const finish = () => {
    if (closing) return
    setClosing(true)
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, '1')
    } catch {
      // ignorar si localStorage no está disponible
    }
    window.setTimeout(() => {
      setClosing(false)
      onClose?.()
    }, closeMs)
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') finish()
      else if (e.key === 'ArrowRight') {
        if (isLast) finish()
        else setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
      } else if (e.key === 'ArrowLeft') {
        setStepIdx((i) => Math.max(0, i - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!open) return null

  const Icon = step.icon

  return (
    <div
      className={`fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-[2px] sm:items-center sm:p-5 ${
        closing ? 'gq-backdrop-out' : 'gq-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Guía paso a paso de Apex Quant"
    >
      <div
        className={`relative w-full max-w-md overflow-hidden rounded-[26px] border border-white/14 bg-gradient-to-b from-[#0F1B30]/96 to-[#070E1C]/98 p-4 shadow-[0_20px_56px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl sm:p-5 ${
          closing ? 'gq-modal-out' : 'gq-modal-in'
        }`}
      >
        {/* Cabecera del paso */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="gq-pill-glow inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#7DD3FC]">
              <Icon className="h-4 w-4" />
            </span>
            <div className="flex items-center gap-1.5">
              <span className="rounded-full border border-white/12 bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                {step.badge}
              </span>
              <span className="font-mono-num text-[11px] font-semibold text-slate-400">
                {stepIdx + 1} / {TOUR_STEPS.length}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={finish}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-slate-300 transition hover:bg-white/14 hover:text-white"
            aria-label="Omitir guía"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Barra de progreso */}
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[#38BDF8] transition-all duration-300 ease-out"
            style={{
              width: `${progressPct}%`,
              backgroundColor: 'var(--gq-accent)',
            }}
          />
        </div>

        {/* Contenido animado por paso */}
        <div key={step.id} className="gq-fade-up mt-3.5">
          <h3 className="text-[17px] font-bold tracking-tight text-white">
            {step.title}
          </h3>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-300">
            {step.desc}
          </p>
        </div>

        {/* Puntos indicadores */}
        <div className="mt-4 flex items-center justify-center gap-1.5">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStepIdx(idx)}
              aria-label={`Ir al paso ${idx + 1}: ${s.title}`}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                idx === stepIdx ? 'w-5 bg-[#38BDF8]' : 'w-1.5 bg-white/20 hover:bg-white/35'
              }`}
              style={idx === stepIdx ? { backgroundColor: 'var(--gq-accent)' } : undefined}
            />
          ))}
        </div>

        {/* Navegación */}
        <div className="mt-4 flex items-center justify-between gap-2">
          {isFirst ? (
            <button
              type="button"
              onClick={finish}
              className="rounded-full px-3 py-2 text-xs font-semibold text-slate-400 transition hover:text-white"
            >
              Omitir
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/12"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Anterior
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (isLast) finish()
              else setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
            }}
            className="gq-pill-glow inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-bold text-[#7DD3FC] transition hover:brightness-110 active:scale-[0.98]"
          >
            {isLast ? 'Empezar' : 'Siguiente'}
            {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  )
}
