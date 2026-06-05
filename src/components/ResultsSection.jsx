import React from 'react'
import ResultCard from './ResultCard'
import { formatSeconds } from '../utils/formatSeconds'

export default function ResultsSection({ results, jumpToTimestamp }) {
  return (
    <div className="results-section">
      <div className="results-header">
        <span className="results-label">Results</span>
        <span className="results-count">{results.length} found</span>
      </div>
      <div className="results-list">
        {results.map((result, index) => (
          <ResultCard
            key={`${result.start}-${result.end}-${index}`}
            result={result}
            index={index}
            jumpToTimestamp={jumpToTimestamp}
            formatSeconds={formatSeconds}
          />
        ))}
      </div>
    </div>
  )
}
