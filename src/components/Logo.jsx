import React from 'react'

export function Logo({ sport = 'default', size = 44 }) {
  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label="Apex Quant Logo"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full transition-all duration-300"
        style={{ filter: 'drop-shadow(0 0 12px rgba(var(--gq-accent-rgb), 0.55))' }}
      >
        <defs>
          <linearGradient id="gqPrismStroke" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" style={{ stopColor: 'var(--gq-accent-light)' }} />
            <stop offset="50%" style={{ stopColor: 'var(--gq-accent)' }} />
            <stop offset="100%" style={{ stopColor: 'rgba(var(--gq-accent-rgb), 0.72)' }} />
          </linearGradient>
          <linearGradient id="gqPrismFill" x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" style={{ stopColor: 'rgba(var(--gq-accent-rgb), 0.22)' }} />
            <stop offset="100%" stopColor="#061423" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {/* Hexágono exterior */}
        <polygon
          points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5"
          fill="url(#gqPrismFill)"
          stroke="url(#gqPrismStroke)"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />

        {/* Facetas internas tipo prisma cristalino */}
        <path
          d="M32 3L32 23M32 3L16 25M32 3L48 25M7 17.5L16 25M57 17.5L48 25M16 25L32 23L48 25M16 25L19 44L32 61M48 25L45 44L32 61M32 23L32 61M7 46.5L19 44M57 46.5L45 44M16 25L32 41L48 25"
          strokeOpacity="0.72"
          strokeWidth="1.5"
          strokeLinejoin="round"
          style={{ stroke: 'var(--gq-accent-light)' }}
        />

        {/* Núcleo brillante */}
        <polygon
          points="32,16 44,28 32,48 20,28"
          fillOpacity="0.16"
          style={{ fill: 'var(--gq-accent)' }}
        />
        <circle cx="32" cy="23" r="2.2" fill="#FFFFFF" fillOpacity="0.92" />
      </svg>

      {sport === 'futbol' && (
        <span
          className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border bg-[#07131F] text-[10px]"
          style={{
            borderColor: 'var(--gq-accent)',
            boxShadow: '0 0 8px rgba(var(--gq-accent-rgb), 0.6)',
          }}
          title="Fútbol Europeo"
        >
          ⚽
        </span>
      )}
      {sport === 'nba' && (
        <span
          className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border bg-[#07131F] text-[10px]"
          style={{
            borderColor: 'var(--gq-accent)',
            boxShadow: '0 0 8px rgba(var(--gq-accent-rgb), 0.6)',
          }}
          title="NBA"
        >
          🏀
        </span>
      )}
    </div>
  )
}
