import React, { useState } from 'react'
import { ShieldAlert, ChevronRight, Clock, Share2 } from 'lucide-react'
import { MatchupBadges } from './TeamBadge'
import { formatPct } from '../utils/format'
import { shareTicketAsImage } from '../utils/shareTicket'

const BLOCK_STYLES = {
  doble: {
    dot: 'bg-[#38BDF8] shadow-[0_0_10px_#38BDF8]',
    accentText: 'text-[#7DD3FC]',
    probBg: 'bg-[#38BDF8]/12 border-[#38BDF8]/25 text-[#7DD3FC]',
    bar: 'from-[#0284C7] via-[#00C8FF] to-[#7DD3FC]',
  },
  comb1: {
    dot: 'bg-emerald-400 shadow-[0_0_10px_#34D399]',
    accentText: 'text-emerald-300',
    probBg: 'bg-emerald-400/12 border-emerald-400/25 text-emerald-300',
    bar: 'from-emerald-600 via-emerald-400 to-teal-300',
  },
  comb2: {
    dot: 'bg-amber-400 shadow-[0_0_10px_#FBBF24]',
    accentText: 'text-amber-300',
    probBg: 'bg-amber-400/12 border-amber-400/25 text-amber-300',
    bar: 'from-amber-600 via-amber-400 to-yellow-200',
  },
  trampa: {
    dot: 'bg-rose-400 shadow-[0_0_10px_#FB7185]',
    accentText: 'text-rose-300',
    probBg: 'bg-rose-400/12 border-rose-400/25 text-rose-300',
    bar: 'from-rose-600 to-rose-400',
  },
}

function TicketCard({ ticket, variant, shortTitle, fecha, theme = 'dark', showNoteMobile = true, onSelectMatch, onToast }) {
  const [sharing, setSharing] = useState(false)
  const style = BLOCK_STYLES[variant]
  const units = Number(ticket.unidades) || 0

  const handleShare = async () => {
    if (sharing || ticket.selecciones.length === 0) return
    setSharing(true)
    try {
      const res = await shareTicketAsImage({
        ticket,
        title: shortTitle || ticket.titulo,
        fecha,
        variant,
        theme,
      })
      if (res?.ok && res.mode === 'download') {
        onToast?.('Tarjeta descargada')
      } else if (res?.ok && res.mode === 'share') {
        onToast?.('Lista para compartir')
      }
    } catch {
      onToast?.('No se pudo generar la tarjeta')
    } finally {
      setSharing(false)
    }
  }

  return (
    <div className="gq-card overflow-hidden rounded-[22px]">
      <div className="flex flex-nowrap items-center justify-between gap-2 px-4 pt-4 pb-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${style.dot}`} />
          <h3 className="min-w-0 truncate text-[13px] font-bold tracking-tight text-white sm:text-base">
            {shortTitle || ticket.titulo}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {ticket.selecciones.length > 0 && (
            <button
              type="button"
              onClick={handleShare}
              disabled={sharing}
              aria-label="Compartir boleto como imagen"
              title="Compartir como imagen"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-slate-300 transition hover:border-white/25 hover:text-white active:scale-95 disabled:opacity-50"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>
          )}
          <span className="gq-dark-pill shrink-0 whitespace-nowrap font-mono-num rounded-full px-2.5 py-1 text-[10.5px] font-semibold text-slate-200 sm:text-xs">
            {units.toFixed(2)} U
          </span>
        </div>
      </div>

      <div className="divide-y divide-white/6 px-2 pb-2 sm:px-3">
        {ticket.selecciones.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-slate-400">
            Sin jugadas de valor hoy tras aplicar filtros de calidad.
          </p>
        ) : (
          ticket.selecciones.map((sel, idx) => (
            <button
              key={`${sel.partidoId}-${idx}`}
              type="button"
              onClick={() => onSelectMatch?.(sel.partidoId)}
              className="gq-ticket-row flex w-full cursor-pointer flex-col gap-2 rounded-2xl px-2.5 py-3 text-left transition hover:bg-white/6 active:scale-[0.99] sm:px-3 sm:py-3.5"
            >
              <div className="flex w-full items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <MatchupBadges local={sel.local} visitante={sel.visitante} size="md" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold leading-snug text-white sm:text-[15px]">
                      {sel.mercado}
                    </p>
                    <p className="truncate text-[11.5px] text-slate-400">
                      {sel.local.nombre} vs {sel.visitante.nombre}
                    </p>
                    {sel.nota && (
                      <p className={`mt-0.5 text-[11px] leading-relaxed text-slate-400/85 sm:text-[11.5px] ${showNoteMobile ? 'line-clamp-1 sm:line-clamp-none' : 'hidden sm:block'}`}>
                        {sel.nota}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={`font-mono-num rounded-full border px-2.5 py-1 text-[12px] font-bold ${style.probBg}`}
                  >
                    {sel.probabilidad}%
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                </div>
              </div>

              <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className={`gq-bar-grow h-full rounded-full bg-gradient-to-r ${style.bar}`}
                  style={{ width: `${Math.max(0, Math.min(100, Number(sel.probabilidad) || 0))}%` }}
                />
              </div>
            </button>
          ))
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-white/6 bg-black/15 px-4 py-2.5 text-[11px] text-slate-400 sm:px-5">
        <span className="truncate">Toca un partido para ver el análisis</span>
        <span className={`shrink-0 whitespace-nowrap font-mono-num font-semibold ${style.accentText}`}>
          Conjunta {formatPct(ticket.probConjunta)}
        </span>
      </div>
    </div>
  )
}

export function SportTicketsView({ title, shortSport, subtitle, icon, data, fecha, theme = 'dark', showNoteMobile = true, onSelectMatch, onToast }) {
  const totalU =
    (Number(data.dobleSegura.unidades) || 0) +
    (Number(data.combinada1.unidades) || 0) +
    (Number(data.combinada2.unidades) || 0)

  const totalPicks =
    data.dobleSegura.selecciones.length +
    data.combinada1.selecciones.length +
    data.combinada2.selecciones.length
  const totalTrampas = data.trampa.length

  const isPending = data?.estadoAnalisis === 'pendiente-6pm'
  const isPartialEarly = data?.estadoAnalisis === 'parcial-temprano'

  return (
    <div className="mx-auto max-w-4xl space-y-3.5">
      <div className="flex items-center justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
            <span className="text-lg sm:text-xl">{icon}</span>
            <span className="truncate">{title}</span>
          </h2>
          {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
        </div>
        <div className="gq-pill-glow shrink-0 rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold whitespace-nowrap">
          <span className="font-mono-num text-[#7DD3FC]">{totalU.toFixed(2)} U</span>
        </div>
      </div>

      {isPending && (
        <section className="gq-card rounded-[22px] border border-amber-400/30 bg-amber-500/[0.06] px-5 py-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
            <Clock className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-white">
            Aún no se ha analizado la jornada NBA
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-amber-100/85">
            {data.mensajePendiente || 'Análisis NBA programado para las 6:00 PM VET (esperando parte médico oficial y descansos B2B para evitar ruido).'}
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/25 px-3 py-1 font-mono-num text-[10.5px] font-semibold text-slate-200">
            <Clock className="h-3 w-3 text-[#38BDF8]" />
            Próxima actualización: 6:00 PM VET
          </p>
        </section>
      )}

      {isPartialEarly && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/25 bg-amber-500/[0.07] px-3.5 py-2.5 text-[11.5px] text-amber-100/90 backdrop-blur-xl">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <p className="leading-snug">
            {data.mensajePendiente || 'Mostrando solo juegos NBA antes de las 6:00 PM VET. El resto se analiza a las 6:00 PM VET.'}
          </p>
        </div>
      )}

      {!isPending && (
        <>
      {/* Tira compacta de resumen de la jornada */}
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/8 bg-white/[0.03] px-3.5 py-1.5 text-[11px] font-medium text-slate-300 backdrop-blur-xl sm:justify-start">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
          <strong className="font-mono-num text-white">{totalPicks}</strong> {totalPicks === 1 ? 'jugada' : 'jugadas'}
        </span>
        <span className="text-white/15">•</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
          <strong className="font-mono-num text-rose-200">{totalTrampas}</strong> {totalTrampas === 1 ? 'trampa' : 'trampas'}
        </span>
      </div>

      <div className="space-y-4">
        <TicketCard
          ticket={data.dobleSegura}
          shortTitle={`Doble Segura · ${shortSport || title}`}
          fecha={fecha}
          theme={theme}
          variant="doble"
          showNoteMobile={showNoteMobile}
          onSelectMatch={onSelectMatch}
          onToast={onToast}
        />
        <TicketCard
          ticket={data.combinada1}
          shortTitle="Combinada 1 · Segura"
          fecha={fecha}
          theme={theme}
          variant="comb1"
          showNoteMobile={showNoteMobile}
          onSelectMatch={onSelectMatch}
          onToast={onToast}
        />
        <TicketCard
          ticket={data.combinada2}
          shortTitle="Combinada 2 · Mejor Pago"
          fecha={fecha}
          theme={theme}
          variant="comb2"
          showNoteMobile={showNoteMobile}
          onSelectMatch={onSelectMatch}
          onToast={onToast}
        />

        <div className="gq-card overflow-hidden rounded-[22px] border border-rose-400/20 bg-rose-500/[0.04]">
          <div className="flex flex-nowrap items-center justify-between gap-2 px-4 pt-4 pb-2.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${BLOCK_STYLES.trampa.dot}`} />
              <h3 className="flex min-w-0 items-center gap-1.5 truncate text-[13px] font-bold tracking-tight text-rose-100 sm:text-base">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                No Tocar · Trampa
              </h3>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-full border border-rose-400/25 bg-rose-500/12 px-2.5 py-1 font-mono-num text-[10.5px] font-semibold text-rose-200">
              0.00 U
            </span>
          </div>

          <div className="divide-y divide-white/6 px-2 pb-2 sm:px-3">
            {data.trampa.length === 0 ? (
              <p className="px-3 py-5 text-center text-xs text-slate-400">
                No hay partidos marcados como trampa hoy.
              </p>
            ) : (
              data.trampa.map((item, idx) => (
                <button
                  key={`${item.partidoId}-${idx}`}
                  type="button"
                  onClick={() => onSelectMatch?.(item.partidoId)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-2.5 py-3 text-left transition hover:bg-rose-500/10 sm:px-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <MatchupBadges local={item.local} visitante={item.visitante} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-white">
                        {item.local.nombre} vs {item.visitante.nombre}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-rose-200/75">
                        {item.motivo}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-rose-300/60" />
                </button>
              ))
            )}
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  )
}
