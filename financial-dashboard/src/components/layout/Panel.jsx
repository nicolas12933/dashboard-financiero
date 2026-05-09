import React from 'react'

export default function Panel({ title, subtitle, children, className, style }) {
  return (
    <div style={{
      background: '#111827',
      border: '0.5px solid #1e293b',
      borderRadius: 10,
      padding: '14px 16px',
      ...style,
    }} className={className}>
      {title && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 500 }}>
            {title}
          </div>
          {subtitle && (
            <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{subtitle}</div>
          )}
        </div>
      )}
      {children}
    </div>
  )
}
