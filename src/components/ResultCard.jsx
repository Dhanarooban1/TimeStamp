import React from 'react'

export default function ResultCard({ result, index, jumpToTimestamp, formatSeconds }) {
  const relevance = Number.isFinite(result.relevance) ? result.relevance : 0
  const timeLabel = `${formatSeconds(result.start)} – ${formatSeconds(result.end)}`

  return (
    <div
      key={`${result.start}-${result.end}-${index}`}
      className="result-card"
      style={{ animationDelay: `${index * 60}ms` }}
      role="button"
      tabIndex={0}
      onClick={() => jumpToTimestamp(result.start)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          jumpToTimestamp(result.start)
        }
      }}
    >
      <div className="card-top">
        <div className="timestamp-chip">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
            <polyline
              points="12,7 12,12 15,14"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          {timeLabel}
        </div>

        <div className="relevance-bar">
          <div className="relevance-dots">
            {Array.from({ length: 10 }, (_, dotIndex) => (
              <span key={dotIndex} className={dotIndex < relevance ? 'filled' : ''} />
            ))}
          </div>
          <span className="relevance-score">{relevance}/10</span>
        </div>
      </div>

      <p className="card-explanation">{result.explanation}</p>
      {result.excerpt ? <p className="card-excerpt">"{result.excerpt}"</p> : null}

      <div className="card-footer">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <polygon points="5,3 19,12 5,21 5,3" fill="currentColor" />
        </svg>
        Jump to this moment
      </div>
    </div>
  )
}
