import React from 'react'

export default function KPICard({ label, value, delta, deltaLabel, color = 'blue', icon, subtitle }) {
  const colorMap = {
    blue: { dot: '#3b82f6', bg: '#1e3a5f', text: '#60a5fa' },
    green: { dot: '#34d399', bg: '#064e3b', text: '#6ee7b7' },
    red: { dot: '#f87171', bg: '#450a0a', text: '#fca5a5' },
    amber: { dot: '#f59e0b', bg: '#451a03', text: '#fcd34d' },
    purple: { dot: '#a78bfa', bg: '#2e1065', text: '#c4b5fd' },
  }
  const c = colorMap[color] || colorMap.blue

  const isPositive = delta > 0
  const isNeutral = delta === 0 || delta == null

  return (
    <div style={{
      background: '#111827',
      border: '0.5px solid #1e293b',
      borderRadius: '10px',
      padding: '16px',
      transition: 'border-color 0.15s',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
        <span style={{ width: 7, height: 7, borderRadius: '50%', background: c.dot, display: 'inline-block', flexShrink: 0 }} />
        <span style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 500 }}>
          {label}
        </span>
      </div>

      <div style={{ fontSize: 26, fontWeight: 500, color: '#f1f5f9', lineHeight: 1.1, marginBottom: 6 }}>
        {value}
      </div>

      {subtitle && (
        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>{subtitle}</div>
      )}

      {deltaLabel != null && (
        <div style={{
          fontSize: 11,
          color: isNeutral ? '#64748b' : isPositive ? '#34d399' : '#f87171',
          display: 'flex', alignItems: 'center', gap: 3,
        }}>
          {!isNeutral && (
            <span style={{ fontSize: 10 }}>{isPositive ? '▲' : '▼'}</span>
          )}
          {deltaLabel}
        </div>
      )}
    </div>
  )
}
