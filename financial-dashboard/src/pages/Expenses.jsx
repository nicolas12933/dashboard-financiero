import React, { useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, ComposedChart, Line, Cell,
} from 'recharts'
import Panel from '../components/layout/Panel'
import { calcCostCenters, calcPareto, calcMonthlyFlow, fmt, pct } from '../utils/financialCalcs'

const TT = {
  contentStyle: { background: '#1a2535', border: '0.5px solid #2d3f5a', borderRadius: 8, color: '#f1f5f9', fontSize: 12 },
  labelStyle: { color: '#f1f5f9', fontWeight: 500 },
}

export default function Expenses({ data }) {
  const centers = useMemo(() => calcCostCenters(data), [data])
  const pareto = useMemo(() => calcPareto(data), [data])
  const monthly = useMemo(() => calcMonthlyFlow(data), [data])

  const last6 = monthly.slice(-6)

  // Evolución por CC (simplificado: últimos 3 meses top 5 CCs)
  const totalAll = centers.reduce((s, c) => s + c.cur, 0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>

        {/* Gastos por CC */}
        <Panel title="Gastos por centro de costos" subtitle="Mes actual vs mes anterior">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={centers.slice(0, 8)} layout="vertical" margin={{ top: 0, right: 60, bottom: 0, left: 80 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={75} />
              <Tooltip {...TT} formatter={v => [fmt(v)]} />
              <Bar dataKey="cur" name="Mes actual" fill="#3b82f6" radius={[0,3,3,0]}>
                {centers.slice(0,8).map((c, i) => (
                  <Cell key={i} fill={c.varPct > 20 ? '#ef4444' : c.varPct > 5 ? '#f59e0b' : '#3b82f6'} />
                ))}
              </Bar>
              <Bar dataKey="prev" name="Mes anterior" fill="#1e293b" radius={[0,3,3,0]} />
            </BarChart>
          </ResponsiveContainer>
          <div style={{ fontSize: 10, color: '#475569', marginTop: 6 }}>
            <span style={{ color: '#ef4444', marginRight: 10 }}>■ +20% MoM</span>
            <span style={{ color: '#f59e0b', marginRight: 10 }}>■ +5–20% MoM</span>
            <span style={{ color: '#3b82f6' }}>■ Estable</span>
          </div>
        </Panel>

        {/* Variación MoM */}
        <Panel title="Variación MoM — semáforo de gastos">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {centers.map((c, i) => {
              const color = c.varPct > 20 ? '#f87171' : c.varPct > 5 ? '#fcd34d' : c.varPct < -5 ? '#34d399' : '#94a3b8'
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 8px', background: '#0f1923', borderRadius: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
                  <span style={{ flex: 1, fontSize: 11, color: '#94a3b8' }}>{c.name}</span>
                  <span style={{ fontSize: 11, color: '#f1f5f9', minWidth: 70, textAlign: 'right' }}>{fmt(c.cur)}</span>
                  <span style={{ fontSize: 11, color, minWidth: 45, textAlign: 'right', fontWeight: 500 }}>
                    {c.varPct > 0 ? '+' : ''}{c.varPct.toFixed(0)}%
                  </span>
                </div>
              )
            })}
          </div>
        </Panel>
      </div>

      {/* Pareto */}
      <Panel title="Análisis de Pareto — concentración 80/20" subtitle="¿Qué proveedores generan el 80% de los egresos?">
        <ResponsiveContainer width="100%" height={240}>
          <ComposedChart data={pareto.slice(0, 15)} margin={{ top: 5, right: 40, bottom: 20, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} angle={-25} dy={8} interval={0} />
            <YAxis yAxisId="left" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
            <YAxis yAxisId="right" orientation="right" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${v.toFixed(0)}%`} domain={[0, 100]} />
            <Tooltip {...TT} formatter={(v, n) => [n === 'accumPct' ? `${v.toFixed(1)}%` : fmt(v), n === 'accumPct' ? '% Acumulado' : 'Egreso']} />
            <Bar yAxisId="left" dataKey="total" fill="#1e3a5f" radius={[3,3,0,0]}>
              {pareto.slice(0,15).map((_, i) => (
                <Cell key={i} fill={i < 3 ? '#ef4444' : i < 6 ? '#f59e0b' : '#1e3a5f'} />
              ))}
            </Bar>
            <Line yAxisId="right" type="monotone" dataKey="accumPct" stroke="#3b82f6" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
        <div style={{ display: 'flex', gap: 16, fontSize: 10, color: '#475569', marginTop: 6 }}>
          <span><span style={{ color: '#ef4444' }}>■</span> Top 3 proveedores</span>
          <span><span style={{ color: '#3b82f6' }}>— % Acumulado</span></span>
          <span style={{ color: '#60a5fa' }}>
            80% de egresos: {pareto.filter(p => p.accumPct <= 80).length} proveedores
          </span>
        </div>
      </Panel>

      {/* Evolución de egresos */}
      <Panel title="Evolución de egresos mensuales">
        <ResponsiveContainer width="100%" height={160}>
          <ComposedChart data={last6} margin={{ top: 5, right: 10, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis dataKey="mes" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
            <Tooltip {...TT} formatter={v => [fmt(v)]} />
            <Bar dataKey="egresos" fill="#450a0a" radius={[3,3,0,0]}>
              {last6.map((m, i) => {
                const prev = last6[i - 1]
                const growing = prev && m.egresos > prev.egresos
                return <Cell key={i} fill={growing ? '#7f1d1d' : '#1e293b'} />
              })}
            </Bar>
            <Line type="monotone" dataKey="egresos" stroke="#f87171" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </Panel>
    </div>
  )
}
