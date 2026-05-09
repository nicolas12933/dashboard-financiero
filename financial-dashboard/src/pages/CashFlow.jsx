import React, { useMemo, useState } from 'react'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, ReferenceLine, ComposedChart, Line,
} from 'recharts'
import Panel from '../components/layout/Panel'
import { calcMonthlyFlow, calcDailyFlow, calcHeatmap, fmt } from '../utils/financialCalcs'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

const TT = {
  contentStyle: { background: '#1a2535', border: '0.5px solid #2d3f5a', borderRadius: 8, color: '#f1f5f9', fontSize: 12 },
  labelStyle: { color: '#f1f5f9', fontWeight: 500 },
}

const INTENSITY_COLORS = ['#0a0e1a', '#1a2540', '#1e3a5f', '#1d4ed8', '#2563eb', '#3b82f6', '#60a5fa']

export default function CashFlow({ data }) {
  const [view, setView] = useState('monthly')
  const monthly = useMemo(() => calcMonthlyFlow(data), [data])
  const daily = useMemo(() => calcDailyFlow(data, 60), [data])
  const heatmap = useMemo(() => calcHeatmap(data), [data])

  // Acumulado
  let accum = 0
  const accumData = monthly.map(m => {
    accum += m.neto
    return { ...m, acumulado: accum }
  })

  // Forecast simple (media móvil 3m)
  const withForecast = monthly.map((m, i) => {
    if (i < 3) return m
    const avg = (monthly[i-1].neto + monthly[i-2].neto + monthly[i-3].neto) / 3
    return { ...m, forecast: Math.round(avg) }
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      {/* Toggle */}
      <div style={{ display: 'flex', gap: 6 }}>
        {['monthly', 'daily', 'heatmap'].map(v => (
          <button key={v} onClick={() => setView(v)} style={{
            padding: '5px 14px', borderRadius: 6, fontSize: 12, cursor: 'pointer', border: 'none',
            background: view === v ? '#1e3a5f' : '#111827',
            color: view === v ? '#60a5fa' : '#64748b',
            borderColor: view === v ? '#2d3f5a' : '#1e293b',
            borderWidth: 0.5, borderStyle: 'solid',
          }}>
            {{ monthly: 'Mensual', daily: 'Diario', heatmap: 'Heatmap' }[v]}
          </button>
        ))}
      </div>

      {view === 'monthly' && (
        <>
          <Panel title="Flujo mensual — ingresos y egresos">
            <ResponsiveContainer width="100%" height={220}>
              <ComposedChart data={withForecast} margin={{ top: 5, right: 10, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="mes" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
                <Tooltip {...TT} formatter={(v, n) => [fmt(v), { ingresos: 'Ingresos', egresos: 'Egresos', neto: 'Neto', forecast: 'Forecast' }[n] || n]} />
                <Bar dataKey="ingresos" fill="#1e3a5f" radius={[3,3,0,0]} />
                <Bar dataKey="egresos" fill="#450a0a" radius={[3,3,0,0]} />
                <Line type="monotone" dataKey="neto" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6', r: 3 }} />
                <Line type="monotone" dataKey="forecast" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                <ReferenceLine y={0} stroke="#1e293b" />
              </ComposedChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: 10, color: '#64748b' }}>
              <span><span style={{ display: 'inline-block', width: 10, height: 10, background: '#1e3a5f', borderRadius: 2, marginRight: 4 }} />Ingresos</span>
              <span><span style={{ display: 'inline-block', width: 10, height: 10, background: '#450a0a', borderRadius: 2, marginRight: 4 }} />Egresos</span>
              <span><span style={{ display: 'inline-block', width: 16, height: 2, background: '#3b82f6', marginRight: 4, verticalAlign: 'middle' }} />Neto</span>
              <span><span style={{ display: 'inline-block', width: 16, height: 2, background: '#f59e0b', marginRight: 4, verticalAlign: 'middle', borderTop: '1.5px dashed #f59e0b' }} />Forecast</span>
            </div>
          </Panel>

          <Panel title="Flujo acumulado" subtitle="Posición de caja acumulada">
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={accumData} margin={{ top: 5, right: 10, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="accumGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="mes" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
                <Tooltip {...TT} formatter={v => [fmt(v), 'Acumulado']} />
                <Area type="monotone" dataKey="acumulado" stroke="#3b82f6" strokeWidth={2} fill="url(#accumGrad)" />
                <ReferenceLine y={0} stroke="#f87171" strokeDasharray="3 3" />
              </AreaChart>
            </ResponsiveContainer>
          </Panel>
        </>
      )}

      {view === 'daily' && (
        <Panel title="Flujo diario — últimos 60 días">
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={daily} margin={{ top: 5, right: 10, bottom: 20, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} interval={6} angle={-30} dy={8} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
              <Tooltip {...TT} formatter={(v, n) => [fmt(v), { ingresos: 'Ingresos', egresos: 'Egresos', neto: 'Neto' }[n] || n]} />
              <Bar dataKey="ingresos" fill="#1e3a5f" radius={[2,2,0,0]} />
              <Bar dataKey="egresos" fill="#450a0a" radius={[2,2,0,0]} />
              <Line type="monotone" dataKey="neto" stroke="#3b82f6" strokeWidth={1.5} dot={false} />
              <ReferenceLine y={0} stroke="#1e293b" />
            </ComposedChart>
          </ResponsiveContainer>
        </Panel>
      )}

      {view === 'heatmap' && (
        <Panel title="Heatmap de actividad financiera" subtitle="Intensidad de movimientos por día">
          <HeatmapGrid data={heatmap} />
        </Panel>
      )}

      {/* Monthly table */}
      <Panel title="Resumen mensual detallado">
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                {['Mes', 'Ingresos', 'Egresos', 'Neto', 'Variación', 'Transacciones'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 10px', color: '#64748b', fontWeight: 500, borderBottom: '0.5px solid #1e293b', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {monthly.slice(-12).reverse().map((m, i) => (
                <tr key={i} style={{ borderBottom: '0.5px solid #1e293b' }}>
                  <td style={{ padding: '7px 10px', color: '#f1f5f9', textTransform: 'capitalize' }}>{m.mesLabel}</td>
                  <td style={{ padding: '7px 10px', color: '#34d399' }}>{fmt(m.ingresos)}</td>
                  <td style={{ padding: '7px 10px', color: '#f87171' }}>{fmt(m.egresos)}</td>
                  <td style={{ padding: '7px 10px', color: m.neto >= 0 ? '#60a5fa' : '#f87171', fontWeight: 500 }}>{fmt(m.neto)}</td>
                  <td style={{ padding: '7px 10px' }}>
                    {i < monthly.length - 1 && (
                      <span style={{ color: m.neto >= monthly[i+1]?.neto ? '#34d399' : '#f87171', fontSize: 11 }}>
                        {m.neto >= (monthly[i+1]?.neto || 0) ? '▲' : '▼'}
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '7px 10px', color: '#94a3b8' }}>{m.numTx}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}

function HeatmapGrid({ data }) {
  if (!data.length) return <div style={{ color: '#475569', fontSize: 12 }}>Sin datos</div>

  const byDate = {}
  data.forEach(d => { byDate[d.date] = d })

  // Generar los últimos 70 días
  const days = []
  const now = new Date()
  for (let i = 69; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000)
    const key = format(d, 'yyyy-MM-dd')
    days.push({ date: key, day: format(d, 'EEE', { locale: es })[0], ...( byDate[key] || { intensity: 0, total: 0 }) })
  }

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 4 }}>
        {days.map((d, i) => (
          <div
            key={i}
            title={`${d.date}: ${fmt(d.total)}`}
            style={{
              height: 28,
              borderRadius: 4,
              background: INTENSITY_COLORS[Math.min(Math.floor(d.intensity * 6), 6)],
              cursor: 'default',
              border: '0.5px solid #1e293b',
            }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center', justifyContent: 'flex-end' }}>
        <span style={{ fontSize: 10, color: '#475569' }}>Menos</span>
        {INTENSITY_COLORS.map((c, i) => (
          <span key={i} style={{ width: 14, height: 14, background: c, borderRadius: 2, display: 'inline-block', border: '0.5px solid #1e293b' }} />
        ))}
        <span style={{ fontSize: 10, color: '#475569' }}>Más</span>
      </div>
    </div>
  )
}
