import React from 'react'

export default function Feedback({ feedback }) {
  if (!feedback) return null

  return (
    <div className={`error-state ${feedback.type}`}>
      <p className="error-text">{feedback.text}</p>
    </div>
  )
}
