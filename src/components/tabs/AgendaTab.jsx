import React from 'react'
import { CalendarClock, ShieldCheck, Globe, CheckCircle2 } from 'lucide-react'

const SCHEDULE = [
  {
    horaVet: '7:00 AM VET',
    utc: '11:00 UTC',
    cron: '0 11 * * *',
    titulo: 'Estudio Inicial, Auditoría y Cartelera Oficial',
    desc: 'Audita la jornada anterior, alimenta lecciones previas, descarga calendario real de ESPN (Fútbol Europa y NBA) y genera los boletos oficiales.',
    color: 'border-[#00C8FF]/45 text-[#00C8FF]',
  },
  {
    horaVet: '6:00 PM VET',
    utc: '22:00 UTC',
    cron: '0 22 * * *',
    titulo: 'Parte Médico Vespertino · NBA',
    desc: 'Actualiza el reporte de bajas/day-to-day, detecta equipos en B2B o calendario apretado y ajusta líneas antes de los juegos nocturnos.',
    color: 'border-[#F59E0B]/45 text-amber-400',
  },
  {
    horaVet: '3:00 AM VET',
    utc: '07:00 UTC',
    cron: '0 7 * * *',
    titulo: 'Auditoría Post-Jornada y Calibración',
    desc: 'Evalúa todos los juegos finalizados del día anterior (incluidos los de costa oeste), mide acierto por mercado y deja listas las lecciones para las 7:00 AM.',
    color: 'border-[#7C3AED]/55 text-purple-300',
  },
]

const CHECKLIST = [
  {
    titulo: 'Veto al -1.5 en fútbol',
    desc: 'Prohibido exigir victoria por 2+ goles si el rival defiende en bloque bajo o suele perder por margen mínimo. Usar Gana +1.5 goles, 1X, X2 o córners/remates.',
  },
  {
    titulo: 'Auditoría estricta de localía (1X vs X2)',
    desc: 'Local cubriendo empate = 1X. Visitante cubriendo empate = X2 o DNB (Empate No Acción).',
  },
  {
    titulo: 'Filtro de BTTS (Ambos Anotan)',
    desc: 'No confiar en rachas históricas si alguno de los dos equipos pierde a su goleador o referente ofensivo principal.',
  },
  {
    titulo: 'Veto NBA por traspasos recientes',
    desc: 'Ningún equipo con traspaso importante en su quinteto titular entra en Doble Segura durante sus primeros 2–3 partidos de ajuste.',
  },
  {
    titulo: 'Protección 1H (1ra Mitad en NBA)',
    desc: 'Usar líneas 1H para evitar desplomes en el 4.° cuarto o garbage time en spreads mayores a -9.5.',
  },
  {
    titulo: 'Piso mínimo de valor (-350)',
    desc: 'Prohibido recomendar 1X, X2 o ML en mega-favoritos (cuota más fuerte que -350). Se busca valor en Gana +1.5/+2.5, Más de 2.5, 1H o se descarta el partido.',
  },
  {
    titulo: 'Tope ±4.5 pts en totales NBA',
    desc: 'Las líneas alternativas Más de / Menos de no pueden alejarse más de 4.5 puntos del O/U oficial de referencia para evitar cuotas sin valor.',
  },
  {
    titulo: 'Anti-Trampa automático y unicidad',
    desc: 'Se bloquean por código paridad engañosa (favorito fuerte con récords iguales), doble B2B y bajas múltiples en ambos lados. No se repite partido en Doble/Combinadas/Soñador (solo en SGP).',
  },
]

export function AgendaTab() {
  return (
    <div className="space-y-4">
      <section className="space-y-3">
        <div className="flex items-center gap-2.5">
          <CalendarClock className="h-5 w-5 text-[#00C8FF]" />
          <div>
            <h2 className="text-lg font-extrabold text-white sm:text-xl">
              Programaciones Diarias Oficiales (VET / UTC-4)
            </h2>
            <p className="text-xs text-slate-400">
              Ejecución automática vía GitHub Actions en 3 ventanas clave del día.
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {SCHEDULE.map((s) => (
            <div key={s.horaVet} className="gq-card rounded-[22px] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`font-mono-num text-base font-extrabold ${s.color.split(' ')[1]}`}>
                  {s.horaVet}
                </span>
                <div className="flex items-center gap-1.5 text-[10px] font-mono-num text-slate-400">
                  <span className="rounded-full border border-white/10 bg-white/6 px-2 py-0.5">{s.utc}</span>
                  <span className="rounded-full border border-white/10 bg-black/25 px-2 py-0.5">
                    {s.cron}
                  </span>
                </div>
              </div>
              <h3 className="mt-2 text-sm font-bold text-white">{s.titulo}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300/90">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="gq-card rounded-[22px] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <h3 className="text-base font-extrabold text-white">
                Checklist Obligatorio Anti-Escudo y Anti-Ruido
              </h3>
              <p className="text-xs text-slate-400">
                Reglas aplicadas sin excepción antes de publicar cualquier pronóstico.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#F43F5E]/40 bg-[#F43F5E]/15 px-2.5 py-1 text-[10px] font-bold uppercase text-rose-300">
            <Globe className="h-3 w-3" /> Europa + Árabe + América (sin Liga MX)
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {CHECKLIST.map((item, idx) => (
            <div
              key={item.titulo}
              className="flex items-start gap-3 rounded-2xl border border-white/8 bg-black/20 p-3.5"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00C8FF]" />
              <div>
                <h4 className="text-xs font-bold text-white">
                  {idx + 1}. {item.titulo}
                </h4>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300/85">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
