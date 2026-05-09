import React, { useState } from 'react'
import Navbar from './components/layout/Navbar'
import Executive from './pages/Executive'
import CashFlow from './pages/CashFlow'
import Expenses from './pages/Expenses'
import Providers from './pages/Providers'
import Operations from './pages/Operations'
import TableView from './pages/TableView'
import { useGoogleSheets } from './hooks/useGoogleSheets'

export default function App() {
  const [activeTab, setActiveTab] = useState('executive')
  const { data, loading, error, lastUpdated, refresh } = useGoogleSheets()

  const pageMap = {
    executive: Executive,
    cashflow: CashFlow,
    expenses: Expenses,
    providers: Providers,
    operations: Operations,
    table: TableView,
  }

  const ActivePage = pageMap[activeTab] || Executive

  return (
    <div style={{ minHeight: '100vh', background: '#0a0e1a', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        lastUpdated={lastUpdated}
        onRefresh={refresh}
        loading={loading}
      />

      <main style={{ flex: 1, padding: '14px 16px', maxWidth: 1600, margin: '0 auto', width: '100%' }}>
        {loading && !data.length ? (
          <LoadingState />
        ) : error ? (
          <ErrorState error={error} />
        ) : (
          <ActivePage data={data} />
        )}
      </main>

      <footer style={{ padding: '8px 16px', borderTop: '0.5px solid #1e293b', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 10, color: '#334155' }}>
          FP&A Dashboard — {data.length.toLocaleString('es-PE')} transacciones cargadas
        </span>
        <span style={{ fontSize: 10, color: '#334155' }}>
          {!import.meta.env.VITE_GOOGLE_SHEETS_URL && '⚠ Usando datos de demostración — configura VITE_GOOGLE_SHEETS_URL en .env'}
        </span>
      </footer>
    </div>
  )
}

function LoadingState() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: 16 }}>
      <div style={{ width: 40, height: 40, border: '2px solid #1e3a5f', borderTop: '2px solid #3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      <p style={{ color: '#64748b', fontSize: 14 }}>Cargando datos desde Google Sheets…</p>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

function ErrorState({ error }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: 12 }}>
      <div style={{ fontSize: 32 }}>⚠</div>
      <p style={{ color: '#f87171', fontSize: 14 }}>Error al cargar datos</p>
      <p style={{ color: '#64748b', fontSize: 12, maxWidth: 400, textAlign: 'center' }}>{error}</p>
      <p style={{ color: '#475569', fontSize: 11 }}>
        Verifica que VITE_GOOGLE_SHEETS_URL esté configurada correctamente en .env
      </p>
    </div>
  )
}
