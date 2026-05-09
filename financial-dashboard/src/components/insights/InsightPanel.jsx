import React from 'react'

const typeConfig = {
  alert: { bg: '#450a0a', border: '#7f1d1d', text: '#fca5a5', badge: '#ef4444', label: 'Alerta' },
  warning: { bg: '#451a03', border: '#78350f', text: '#fcd34d', badge: '#f59e0b', label: 'Riesgo' },
  positive: { bg: '#052e16', border: '#14532d', text: '#6ee7b7', badge: '#34d399', label: 'Positivo' },
  info: { bg: '#0f1f3d', border: '#1e3a5f', text: '#93c5fd', badge: '#3b82f6', label: 'Info' },
}

export default function InsightPanel({ insights }) {
  if (!insights?.length) return null

  return (
    <div>
      {insights.map((ins, i) => {
        const cfg = typeConfig[ins.type] || typeConfig.info
        return (
          <div key={i} style={{
            background: cfg.bg,
            border: `0.5px solid ${cfg.border}`,
            borderRadius: 8,
            padding: '9px 12px',
            marginBottom: 8,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
              <span style={{
                background: cfg.badge,
                color: '#fff',
                fontSize: 9,
                fontWeight: 600,
                padding: '2px 7px',
                borderRadius: 10,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}>
                {cfg.label}
              </span>
              <span style={{ fontSize: 11, fontWeight: 500, color: cfg.text }}>{ins.title}</span>
            </div>
            <p style={{ margin: 0, fontSize: 11, color: cfg.text, opacity: 0.85, lineHeight: 1.45 }}>
              {ins.text}
            </p>
          </div>
        )
      })}
    </div>
  )
}
