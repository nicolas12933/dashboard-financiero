import React, { useMemo } from 'react'
import {
  ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  AreaChart, Area, CartesianGrid, Cell, PieChart, Pie, Legend,
} from 'recharts'
import KPICard from '../components/kpis/KPICard'
import InsightPanel from '../components/insights/InsightPanel'
import Panel from '../components/layout/Panel'
import {
  calcKPIs, calcMonthlyFlow, calcProviders, calcCostCenters,
  generateInsights, fmt, pct,
} from '../utils/financialCalcs'

const TOOLTIP_STYLE = {
  contentStyle: { background: '#1a2535', border: '0.5px solid #2d3f5a', borderRadius: 8, color: '#f1f5f9', fontSize: 12 },
  itemStyle: { color: '#94a3b8' },
  labelStyle: { color: '#f1f5f9', fontWeight: 500 },
}

export default function Executive({ data }) {
  const kpis = useMemo(() => calcKPIs(data), [data])
  const monthly = useMemo(() => calcMonthlyFlow(data), [data])
  const providers = useMemo(() => calcProviders(data, 8), [data])
  const centers = useMemo(() => calcCostCenters(data), [data])
  const insights = useMemo(() => generateInsights(data), [data])

  const last6 = monthly.slice(-6)

  const COLORS = ['#3b82f6', '#34d399', '#f59e0b', '#a78bfa', '#f87171', '#38bdf8', '#fb7185']

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
        <KPICard
          label="Ingresos totales" color="green"
          value={fmt(kpis.totalIngresos)}
          deltaLabel={`${pct(kpis.varIngresos)} vs mes ant.`}
          delta={kpis.varIngresos}
        />
        <KPICard
          label="Egresos totales" color="red"
          value={fmt(kpis.totalEgresos)}
          deltaLabel={`${pct(kpis.varEgresos)} vs mes ant.`}
          delta={kpis.varEgresos}
        />
        <KPICard
          label="Flujo neto" color="blue"
          value={fmt(kpis.flujoNeto)}
          deltaLabel={`Margen: ${kpis.margin.toFixed(1)}%`}
          delta={kpis.flujoNeto}
        />
        <KPICard
          label="Burn rate diario" color="amber"
          value={fmt(kpis.burnRate)}
          deltaLabel="Promedio últimos 30d"
        />
        <KPICard
          label="Transacciones" color="purple"
          value={kpis.numTx.toLocaleString('es-PE')}
          deltaLabel={`Ticket prom: ${fmt(kpis.ticketProm)}`}
        />
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
        <Panel title="Flujo mensual — ingresos vs egresos" subtitle="Últimos 6 meses">
          <ResponsiveContainer width="100%" height={180}>
            <ComposedChart data={last6} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="mes" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
              <Tooltip {...TOOLTIP_STYLE} formatter={(v, n) => [fmt(v), n === 'ingresos' ? 'Ingresos' : n === 'egresos' ? 'Egresos' : 'Neto']} />
              <Bar dataKey="ingresos" fill="#1e3a5f" radius={[3,3,0,0]} name="ingresos" />
              <Bar dataKey="egresos" fill="#450a0a" radius={[3,3,0,0]} name="egresos" />
              <Line type="monotone" dataKey="neto" stroke="#3b82f6" strokeWidth={2} dot={false} name="neto" />
            </ComposedChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Distribución de egresos" subtitle="Por centro de costos">
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={centers.slice(0, 6)}
                dataKey="cur"
                nameKey="name"
                cx="50%" cy="50%"
                innerRadius={45}
                outerRadius={70}
                paddingAngle={2}
              >
                {centers.slice(0, 6).map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [fmt(v)]} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px', marginTop: 4 }}>
            {centers.slice(0, 6).map((c, i) => (
              <span key={i} style={{ fontSize: 10, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: COLORS[i], display: 'inline-block' }} />
                {c.name}
              </span>
            ))}
          </div>
        </Panel>
      </div>

      {/* Bottom row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>

        {/* Top proveedores */}
        <Panel title="Top proveedores por egreso">
          {providers.slice(0, 6).map((p, i) => (
            <div key={i} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span style={{ fontSize: 11, color: '#94a3b8', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 8 }}>
                  {p.name}
                </span>
                <span style={{ fontSize: 11, color: '#60a5fa', flexShrink: 0 }}>
                  {p.pct.toFixed(1)}%
                </span>
              </div>
              <div style={{ height: 4, background: '#1e293b', borderRadius: 2 }}>
                <div style={{ height: 4, background: '#3b82f6', borderRadius: 2, width: `${p.pct}%`, maxWidth: '100%' }} />
              </div>
            </div>
          ))}
        </Panel>

        {/* Centros de costos */}
        <Panel title="Centros de costos" subtitle="Variación MoM">
          {centers.slice(0, 7).map((c, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, padding: '4px 0', borderBottom: '0.5px solid #1e293b' }}>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>{c.name}</span>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span style={{ fontSize: 11, color: '#f1f5f9' }}>{fmt(c.cur)}</span>
                <span style={{ fontSize: 10, color: c.varPct > 0 ? '#f87171' : '#34d399', minWidth: 36, textAlign: 'right' }}>
                  {c.varPct > 0 ? '▲' : '▼'} {Math.abs(c.varPct).toFixed(0)}%
                </span>
              </div>
            </div>
          ))}
        </Panel>

        {/* Insights */}
        <Panel title="Insights automáticos">
          <InsightPanel insights={insights} />
        </Panel>
      </div>
    </div>
  )
}
