import React from 'react'

export default function SearchSection({ question, setQuestion, onSearch, isLoading, canSearch }) {
  return (
    <div className="search-section">
      <div className="input-group">
        <svg className="input-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="1.5" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <input
          type="text"
          id="questionInput"
          className="question-input"
          placeholder="What do you want to find in this video?"
          maxLength={200}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              onSearch()
            }
          }}
          disabled={isLoading}
        />
      </div>

      <button
        className={`find-btn ${isLoading ? 'loading' : ''}`}
        type="button"
        onClick={onSearch}
        disabled={!canSearch}
      >
        <span className="btn-text">Find Timestamps</span>
        <span className="btn-loader" />
      </button>
    </div>
  )
}
