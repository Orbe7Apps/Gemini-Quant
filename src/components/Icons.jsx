import React from 'react'

export function SoccerBallIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <polygon points="12,7.3 15.6,9.9 14.2,14.1 9.8,14.1 8.4,9.9" fill="currentColor" fillOpacity="0.22" />
      <line x1="12" y1="2.5" x2="12" y2="7.3" />
      <line x1="20.9" y1="8.7" x2="15.6" y2="9.9" />
      <line x1="17.5" y1="19.8" x2="14.2" y2="14.1" />
      <line x1="6.5" y1="19.8" x2="9.8" y2="14.1" />
      <line x1="3.1" y1="8.7" x2="8.4" y2="9.9" />
    </svg>
  )
}
