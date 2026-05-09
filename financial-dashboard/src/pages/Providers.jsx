import React, { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, PieChart, Pie } from 'recharts'
import Panel from '../components/layout/Panel'
import { calcProviders, fmt } from '../utils/financialCalcs'

const TT = {
  contentStyle: { background: '#1a2535', border: '0.5px solid #2d3f5a', borderRadius: 8, color: '#f1f5f9', fontSize: 12 },
  labelStyle: { color: '#f1f5f9', fontWeight: 500 },
}

const COLORS = ['#3b82f6','#34d399','#f59e0b','#a78bfa','#f87171','#38bdf8','#fb7185','#4ade80','#facc15','#c084fc']

export default function Providers({ data }) {
  const providers = useMemo(() => calcProviders(data, 15), [data])

  // Concentración Herfindahl (HHI) — indica riesgo de dependencia
  const totalEgresos = providers.reduce((s, p) => s + p.total, 0)
  const hhi = providers.reduce((s, p) => {
    const share = totalEgresos > 0 ? (p.total / totalEgresos) * 100 : 0
    return s + share * share
  }, 0)
  const hhiRisk = hhi > 2500 ? 'Alto' : hhi > 1000 ? 'Moderado' : 'Bajo'
  const hhiColor = hhi > 2500 ? '#f87171' : hhi > 1000 ? '#fcd34d' : '#34d399'

  // Proveedores con más de 10 transacciones (posiblemente recurrentes)
  const recurrentes = providers.filter(p => p.count >= 5)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      {/* HHI + resumen */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
        <div style={{ background: '#111827', border: '0.5px solid #1e293b', borderRadius: 10, padding: 16 }}>
          <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Índice HHI</div>
          <div style={{ fontSize: 26, fontWeight: 500, color: hhiColor }}>{Math.round(hhi)}</div>
          <div style={{ fontSize: 11, color: hhiColor, marginTop: 4 }}>Concentración {hhiRisk}</div>
        </div>
        <div style={{ background: '#111827', border: '0.5px solid #1e293b', borderRadius: 10, padding: 16 }}>
          <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Proveedores únicos</div>
          <div style={{ fontSize: 26, fontWeight: 500, color: '#f1f5f9' }}>{providers.length}</div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>En el período</div>
        </div>
        <div style={{ background: '#111827', border: '0.5px solid #1e293b', borderRadius: 10, padding: 16 }}>
          <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Top 1 concentración</div>
          <div style={{ fontSize: 26, fontWeight: 500, color: providers[0]?.pct > 30 ? '#f87171' : '#f1f5f9' }}>
            {providers[0]?.pct.toFixed(1) || '0'}%
          </div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {providers[0]?.name || '-'}
          </div>
        </div>
        <div style={{ background: '#111827', border: '0.5px solid #1e293b', borderRadius: 10, padding: 16 }}>
          <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Recurrentes (≥5 tx)</div>
          <div style={{ fontSize: 26, fontWeight: 500, color: '#f1f5f9' }}>{recurrentes.length}</div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>{fmt(recurrentes.reduce((s,p) => s + p.total, 0))} total</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 12 }}>
        {/* Barras de proveedores */}
        <Panel title="Top 12 proveedores por volumen de pagos">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={providers.slice(0,12)} layout="vertical" margin={{ top: 0, right: 80, bottom: 0, left: 120 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} width={115} />
              <Tooltip {...TT} formatter={(v, n) => [n === 'pct' ? `${v.toFixed(1)}%` : fmt(v), n === 'pct' ? '% del total' : 'Monto']} />
              <Bar dataKey="total" name="total" radius={[0,3,3,0]}>
                {providers.slice(0,12).map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} opacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        {/* Pie concentración */}
        <Panel title="Concentración de egresos">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={[
                  ...providers.slice(0, 5),
                  { name: 'Resto', total: providers.slice(5).reduce((s, p) => s + p.total, 0) }
                ]}
                dataKey="total"
                nameKey="name"
                cx="50%" cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
              >
                {[...providers.slice(0,5), {}].map((_, i) => (
                  <Cell key={i} fill={i < 5 ? COLORS[i] : '#1e293b'} />
                ))}
              </Pie>
              <Tooltip {...TT} formatter={v => [fmt(v)]} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {providers.slice(0, 5).map((p, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: COLORS[i], flexShrink: 0 }} />
                <span style={{ fontSize: 10, color: '#94a3b8', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                <span style={{ fontSize: 10, color: COLORS[i] }}>{p.pct.toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* Tabla detallada */}
      <Panel title="Detalle de proveedores">
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                {['#', 'Razón social', 'Total pagado', '% del total', 'N° operaciones', 'Ticket promedio', 'Riesgo'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '6px 10px', color: '#64748b', fontWeight: 500, borderBottom: '0.5px solid #1e293b', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {providers.map((p, i) => {
                const risk = p.pct > 25 ? { label: 'Alto', color: '#f87171', bg: '#450a0a' }
                  : p.pct > 10 ? { label: 'Medio', color: '#fcd34d', bg: '#451a03' }
                  : { label: 'Bajo', color: '#34d399', bg: '#052e16' }
                return (
                  <tr key={i} style={{ borderBottom: '0.5px solid #1e293b' }}>
                    <td style={{ padding: '7px 10px', color: '#475569' }}>{i + 1}</td>
                    <td style={{ padding: '7px 10px', color: '#f1f5f9' }}>{p.name}</td>
                    <td style={{ padding: '7px 10px', color: '#f87171' }}>{fmt(p.total)}</td>
                    <td style={{ padding: '7px 10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ width: 60, height: 4, background: '#1e293b', borderRadius: 2 }}>
                          <div style={{ width: `${p.pct}%`, maxWidth: '100%', height: 4, background: '#3b82f6', borderRadius: 2 }} />
                        </div>
                        <span style={{ color: '#94a3b8', fontSize: 11 }}>{p.pct.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td style={{ padding: '7px 10px', color: '#94a3b8' }}>{p.count}</td>
                    <td style={{ padding: '7px 10px', color: '#94a3b8' }}>{fmt(p.ticketProm)}</td>
                    <td style={{ padding: '7px 10px' }}>
                      <span style={{ background: risk.bg, color: risk.color, fontSize: 10, padding: '2px 8px', borderRadius: 10 }}>
                        {risk.label}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}
