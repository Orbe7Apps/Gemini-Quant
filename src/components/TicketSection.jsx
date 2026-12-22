import React from 'react'
import { ShieldAlert } from 'lucide-react'
import { MatchupBadges } from './TeamBadge'
import { formatBs, formatPct } from '../utils/format'

const BLOCK_STYLES = {
  doble: {
    border: 'border-[#00C8FF]/55',
    bar: 'bg-gradient-to-r from-[#00B4FF] via-[#00C8FF] to-[#0EA5E9]',
    titleText: 'text-white',
    pillText: 'text-white',
    accentText: 'text-[#38BDF8]',
  },
  comb1: {
    border: 'border-[#22C55E]/55',
    bar: 'bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#16A34A]',
    titleText: 'text-white',
    pillText: 'text-white',
    accentText: 'text-emerald-400',
  },
  comb2: {
    border: 'border-[#F59E0B]/60',
    bar: 'bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#F59E0B]',
    titleText: 'text-[#07131F]',
    pillText: 'text-white',
    accentText: 'text-amber-300',
  },
  trampa: {
    border: 'border-[#F43F5E]/60',
    bar: 'bg-gradient-to-r from-[#F43F5E] via-[#FB7185] to-[#E11D48]',
    titleText: 'text-white',
    pillText: 'text-white',
    accentText: 'text-rose-300',
  },
}

function TicketCard({ ticket, variant, bankroll, useSingleSportUnits, shortTitle, onSelectMatch }) {
  const style = BLOCK_STYLES[variant]
  const units = useSingleSportUnits ? ticket.unidadesUnSoloDeporte : ticket.unidades
  const montoBs = bankroll * 0.01 * units

  return (
    <div className={`gq-card overflow-hidden rounded-2xl border ${style.border}`}>
      <div className={`flex flex-nowrap items-center justify-between gap-2 px-3 py-2.5 sm:px-4 ${style.bar}`}>
        <h3 className={`min-w-0 truncate text-[11.5px] font-extrabold uppercase tracking-wide sm:text-base ${style.titleText}`}>
          {shortTitle || ticket.titulo}
        </h3>
        <span className={`gq-dark-pill shrink-0 whitespace-nowrap font-mono-num rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold sm:px-3 sm:py-1 sm:text-xs ${style.pillText}`}>
          {units.toFixed(2)} U · {formatBs(montoBs)}
        </span>
      </div>

      <div className="divide-y divide-slate-700/45 bg-[#0E1F30]/95">
        {ticket.selecciones.length === 0 ? (
          <p className="px-4 py-5 text-center text-xs text-slate-400">
            Sin jugadas de valor en este boleto tras aplicar los filtros de calidad.
          </p>
        ) : (
          ticket.selecciones.map((sel, idx) => (
          <button
            key={`${sel.partidoId}-${idx}`}
            type="button"
            onClick={() => onSelectMatch?.(sel.partidoId)}
            className="flex w-full cursor-pointer flex-col gap-2 px-4 py-3 text-left transition hover:bg-[#00C8FF]/8 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="h-1.5 w-1.5 rounded-full bg-white shrink-0" />
              <MatchupBadges local={sel.local} visitante={sel.visitante} size="md" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">
                  {sel.mercado}{' '}
                  <span className="font-normal text-slate-300/90">
                    ({sel.local.nombre} vs {sel.visitante.nombre})
                  </span>
                </p>
                {sel.nota && <p className="mt-0.5 text-[11px] text-slate-400">{sel.nota}</p>}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 pl-5 sm:pl-0">
              <span className={`font-mono-num rounded-md bg-[#07131F]/80 px-2 py-0.5 text-[11px] font-bold border border-slate-700/70 ${style.accentText}`}>
                {sel.probabilidad}%
              </span>
              <span className="text-[11px] font-semibold text-slate-400">Ver ›</span>
            </div>
          </button>
          ))
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 bg-[#081523] px-4 py-2 text-[11px] text-slate-400">
        <span className="min-w-0 truncate sm:whitespace-normal">{ticket.subtitulo}</span>
        <span className={`shrink-0 whitespace-nowrap font-mono-num font-bold ${style.accentText}`}>
          Conjunta: {formatPct(ticket.probConjunta)}
        </span>
      </div>
    </div>
  )
}

export function SportTicketsView({ title, shortSport, subtitle, icon, data, bankroll, modoExposicion, onSelectMatch }) {
  const useSingleSportUnits = modoExposicion === 'unico'
  const totalU =
    (useSingleSportUnits
      ? data.dobleSegura.unidadesUnSoloDeporte
      : data.dobleSegura.unidades) +
    (useSingleSportUnits
      ? data.combinada1.unidadesUnSoloDeporte
      : data.combinada1.unidades) +
    (useSingleSportUnits
      ? data.combinada2.unidadesUnSoloDeporte
      : data.combinada2.unidades)

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-col items-center gap-2.5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
        <div>
          <h2 className="flex items-center justify-center gap-2 text-lg font-extrabold uppercase tracking-wide text-white sm:justify-start sm:text-xl">
            <span>{icon}</span>
            <span>{title}</span>
          </h2>
          {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
        </div>
        <div className="gq-pill-glow flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold whitespace-nowrap">
          <span className="font-mono-num text-white">{totalU.toFixed(2)} U</span>
          <span className="text-cyan-400">·</span>
          <span className="font-mono-num text-[#38BDF8]">
            {formatBs(bankroll * 0.01 * totalU)}
          </span>
        </div>
      </div>

      <div className="space-y-4">
        <TicketCard
          ticket={data.dobleSegura}
          shortTitle={`DOBLE SEGURA · ${shortSport || title}`}
          variant="doble"
          bankroll={bankroll}
          useSingleSportUnits={useSingleSportUnits}
          onSelectMatch={onSelectMatch}
        />
        <TicketCard
          ticket={data.combinada1}
          shortTitle="COMBINADA 1 · LA MÁS SEGURA"
          variant="comb1"
          bankroll={bankroll}
          useSingleSportUnits={useSingleSportUnits}
          onSelectMatch={onSelectMatch}
        />
        <TicketCard
          ticket={data.combinada2}
          shortTitle="COMBINADA 2 · MEJOR PAGO"
          variant="comb2"
          bankroll={bankroll}
          useSingleSportUnits={useSingleSportUnits}
          onSelectMatch={onSelectMatch}
        />

        <div className={`gq-card overflow-hidden rounded-2xl border ${BLOCK_STYLES.trampa.border}`}>
          <div className={`flex items-center justify-between gap-2 px-4 py-2.5 ${BLOCK_STYLES.trampa.bar}`}>
            <h3 className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-xs font-extrabold uppercase tracking-wide text-white sm:gap-2 sm:text-base">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              NO TOCAR · TRAMPA
            </h3>
            <span className="gq-dark-pill shrink-0 whitespace-nowrap font-mono-num rounded-full px-2.5 py-1 text-[10.5px] font-extrabold text-white sm:px-3 sm:text-xs">
              BLOQUEADO · 0.00 U
            </span>
          </div>

          <div className="divide-y divide-slate-700/45 bg-[#0E1F30]/95">
            {data.trampa.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-slate-400">
                No hay partidos marcados como trampa en esta jornada.
              </p>
            ) : (
              data.trampa.map((item, idx) => (
                <button
                  key={`${item.partidoId}-${idx}`}
                  type="button"
                  onClick={() => onSelectMatch?.(item.partidoId)}
                  className="flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left transition hover:bg-[#F43F5E]/10"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-white shrink-0" />
                  <MatchupBadges local={item.local} visitante={item.visitante} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      {item.local.nombre} vs {item.visitante.nombre}{' '}
                      <span className="font-normal text-rose-300">— {item.liga}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-300/90">{item.motivo}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
