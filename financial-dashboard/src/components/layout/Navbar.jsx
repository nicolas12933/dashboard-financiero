import React from 'react'

const TABS = [
  { id: 'executive', label: 'Resumen ejecutivo' },
  { id: 'cashflow', label: 'Flujo de caja' },
  { id: 'expenses', label: 'Gastos' },
  { id: 'providers', label: 'Proveedores' },
  { id: 'operations', label: 'Operativo' },
  { id: 'table', label: 'Tabla' },
]

export default function Navbar({ activeTab, setActiveTab, lastUpdated, onRefresh, loading }) {
  return (
    <nav style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '10px 16px',
      background: '#111827',
      borderBottom: '0.5px solid #1e293b',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      flexWrap: 'wrap',
      gap: 8,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: '#f1f5f9', letterSpacing: '-0.01em' }}>
          FP&A
        </span>
        <span style={{ fontSize: 10, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Dashboard Ejecutivo
        </span>
      </div>

      <div style={{ display: 'flex', gap: 2, overflowX: 'auto' }}>
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '5px 12px',
              borderRadius: 6,
              fontSize: 12,
              cursor: 'pointer',
              border: 'none',
              fontWeight: 400,
              whiteSpace: 'nowrap',
              background: activeTab === tab.id ? '#1e3a5f' : 'transparent',
              color: activeTab === tab.id ? '#60a5fa' : '#64748b',
              transition: 'all 0.15s',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {lastUpdated && (
          <span style={{ fontSize: 11, color: '#475569' }}>
            {lastUpdated.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
        <button
          onClick={onRefresh}
          disabled={loading}
          style={{
            background: 'transparent',
            border: '0.5px solid #1e293b',
            borderRadius: 6,
            color: loading ? '#475569' : '#94a3b8',
            cursor: loading ? 'default' : 'pointer',
            padding: '4px 8px',
            fontSize: 11,
            display: 'flex', alignItems: 'center', gap: 4,
          }}
        >
          <span style={{ display: 'inline-block', animation: loading ? 'spin 1s linear infinite' : 'none' }}>↻</span>
          {loading ? 'Cargando…' : 'Actualizar'}
        </button>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </nav>
  )
}
