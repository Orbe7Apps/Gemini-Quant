import React from 'react'
import { BookOpen } from 'lucide-react'

const SIGLAS = [
  {
    sigla: '1X',
    nombre: 'Doble Oportunidad Local o Empate',
    categoria: 'Fútbol',
    color: 'text-[#00C8FF] border-[#00C8FF]/40 bg-[#00C8FF]/10',
    desc: 'Cubre victoria del equipo local o empate. Solo se pierde si gana el visitante.',
    ejemplo: 'Arsenal 1X vs Crystal Palace: aciertas con 1-0, 2-1 o 1-1.',
  },
  {
    sigla: 'X2',
    nombre: 'Doble Oportunidad Empate o Visitante',
    categoria: 'Fútbol',
    color: 'text-[#00C8FF] border-[#00C8FF]/40 bg-[#00C8FF]/10',
    desc: 'Cubre empate o victoria del equipo visitante. Ideal para no exponer el boleto ante empates cerrados.',
    ejemplo: 'Girona X2 en campo del Betis: aciertas si empatan o gana Girona.',
  },
  {
    sigla: 'ML',
    nombre: 'Moneyline (Ganador del Partido)',
    categoria: 'Todos',
    color: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
    desc: 'Apuesta directa al ganador final del encuentro, sin hándicap de goles o puntos.',
    ejemplo: 'Denver Nuggets ML: basta que gane por 1 punto (incluye prórroga en NBA).',
  },
  {
    sigla: '1H',
    nombre: 'First Half (1ra Mitad)',
    categoria: 'NBA',
    color: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
    desc: 'Solo cuentan los dos primeros cuartos. Protege contra desplomes en el 4.° cuarto o garbage time.',
    ejemplo: 'Boston Celtics 1H ML: aciertas si Boston se va al descanso ganando.',
  },
  {
    sigla: 'BTTS',
    nombre: 'Both Teams To Score (Ambos Anotan)',
    categoria: 'Fútbol',
    color: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
    desc: 'Requiere que ambos equipos marquen al menos 1 gol. En Gemini Quant se filtra si falta un goleador titular.',
    ejemplo: 'Betis vs Girona BTTS: aciertas con 1-1, 2-1, 1-2, etc.',
  },
  {
    sigla: 'DNB',
    nombre: 'Draw No Bet (Empate No Acción)',
    categoria: 'Fútbol',
    color: 'text-[#00C8FF] border-[#00C8FF]/40 bg-[#00C8FF]/10',
    desc: 'Si tu equipo gana, aciertas; si empatan, la jugada se anula (reembolso) y no tumba la combinada.',
    ejemplo: 'Inter DNB vs Como: un 0-0 devuelve la cuota a 1.00.',
  },
  {
    sigla: 'xG / xGA',
    nombre: 'Goles Esperados / En Contra',
    categoria: 'Métrica Fútbol',
    color: 'text-purple-300 border-purple-500/40 bg-purple-500/10',
    desc: 'Mide la calidad real de las ocasiones creadas (xG) y concedidas (xGA), más confiable que el marcador aislado.',
    ejemplo: 'Un equipo con xG 2.1 y xGA 0.72 domina el juego aunque haya empatado 1-1.',
  },
  {
    sigla: 'B2B',
    nombre: 'Back-to-Back (Juegos Seguidos)',
    categoria: 'NBA',
    color: 'text-rose-300 border-rose-500/40 bg-rose-500/10',
    desc: 'Cuando un equipo juega dos noches consecutivas, normalmente con viaje y menos piernas en la 2da mitad.',
    ejemplo: 'Orlando en B2B visitando a Boston sufre mayor desgaste defensivo.',
  },
  {
    sigla: 'ATS',
    nombre: 'Against The Spread (Contra la Línea)',
    categoria: 'NBA',
    color: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
    desc: 'Récord de un equipo cubriendo el hándicap fijado por las casas de apuestas.',
    ejemplo: 'Si un equipo es -6.5 y gana por 8 puntos, cubre el ATS.',
  },
  {
    sigla: '1 U',
    nombre: 'Unidad Base de Riesgo (1%)',
    categoria: 'Gestión',
    color: 'text-[#00C8FF] border-[#00C8FF]/40 bg-[#00C8FF]/10',
    desc: 'Medida estándar de riesgo equivalente al 1% de tu capital destinado a apuestas.',
    ejemplo: 'Si un boleto recomienda 0.50 U, equivale al 0.5% de tu capital.',
  },
  {
    sigla: 'Vig / +EV',
    nombre: 'Margen de la Casa / Valor Positivo',
    categoria: 'Matemática',
    color: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
    desc: 'El Vig es la comisión oculta en las cuotas. +EV ocurre cuando tu probabilidad real supera la implícita de la cuota.',
    ejemplo: 'Cuota -110 implica 52.4%; si tu modelo estima 58%, hay +EV.',
  },
]

export function SiglasTab() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5">
        <BookOpen className="h-5 w-5 text-[#00C8FF]" />
        <div>
          <h2 className="text-lg font-extrabold text-white sm:text-xl">
            Glosario de Siglas y Conceptos
          </h2>
          <p className="text-xs text-slate-400">
            Referencia rápida con ejemplos reales usados en los boletos de Gemini Quant.
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {SIGLAS.map((item) => (
          <article
            key={item.sigla}
            className="gq-card flex flex-col justify-between rounded-[22px] p-4 transition hover:border-white/20"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className={`font-mono-num rounded-lg border px-2.5 py-1 text-sm font-extrabold ${item.color}`}>
                  {item.sigla}
                </span>
                <span className="rounded-full border border-white/10 bg-white/6 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                  {item.categoria}
                </span>
              </div>
              <h3 className="mt-2.5 text-sm font-bold text-white">{item.nombre}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300/90">{item.desc}</p>
            </div>
            <div className="mt-3 rounded-xl border border-white/8 bg-black/20 px-3 py-2 text-[11px] text-slate-400">
              <strong className="text-slate-200">Ejemplo:</strong> {item.ejemplo}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
