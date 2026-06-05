import React from 'react'

export default function ApiSection({ apiKey, setApiKey, onSave }) {
  return (
    <div className="api-section">
      <div className="api-label">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        OpenAI API Key
      </div>
      <div className="api-input-row">
        <input
          type="password"
          id="apiKeyInput"
          className="api-input"
          placeholder="sk-..."
          value={apiKey}
          onChange={(event) => setApiKey(event.target.value)}
        />
        <button className="save-btn" type="button" onClick={onSave}>
          Save
        </button>
      </div>
      <p className="api-hint">Your key is stored locally and never shared.</p>
    </div>
  )
}
