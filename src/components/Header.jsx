import React from 'react'

export default function Header({ isPro, usage, freeLimit }) {
  return (
    <header className="header">
      <div className="logo">
        <div className="logo-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
            <polyline
              points="12,6 12,12 16,14"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <span className="logo-text">TimeMark</span>
      </div>

      <div className={`usage-badge ${isPro ? 'none' : ''} ${!isPro && usage >= freeLimit ? 'danger' : ''}`}>
        <span>{Math.max(0, freeLimit - usage)}</span> left today
      </div>
    </header>
  )
}
