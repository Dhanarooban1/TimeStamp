import React from 'react'

export default function VideoBar({ isVideoActive, currentVideoTitle }) {
  return (
    <div className={`video-bar ${isVideoActive ? 'active' : ''}`}>
      <div className="video-dot" />
      <span className="video-title">{currentVideoTitle}</span>
    </div>
  )
}
