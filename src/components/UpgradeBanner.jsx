import React from 'react'

export default function UpgradeBanner({ handleUpgrade }) {
  return (
    <div className="upgrade-banner">
      <div className="upgrade-content">
        <span className="upgrade-emoji">⚡</span>
        <div>
          <p className="upgrade-title">You&apos;ve used all free searches</p>
          <p className="upgrade-sub">Upgrade to Pro for unlimited access</p>
        </div>
      </div>
      <button className="upgrade-btn" type="button" onClick={handleUpgrade}>
        Upgrade
      </button>
    </div>
  )
}
