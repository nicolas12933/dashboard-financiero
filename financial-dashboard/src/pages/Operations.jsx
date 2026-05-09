import React, { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ScatterChart, Scatter, Cell } from 'recharts'
import Panel from '../components/layout/Panel'
import { detectAnomalies, fmt } from '../utils/financialCalcs'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

const TT = {
  contentStyle: { background: '#1a2535', border: '0.5px solid #2d3f5a', borderRadius: 8, color: '#f1f5f9', fontSize: 12 },
  labelStyle: { color: '#f1f5f9', fontWeight: 500 },
}

export default function Operations({ data }) {
  const anomalies = useMemo(() => detectAnomalies(data), [data])

  // Distribución por tipo
  const byTipo = useMemo(() => {
    const map = {}
    data.forEach(r => {
      const k = r.tipo || 'Sin tipo'
      if (!map[k]) map[k] = { name: k, count: 0, total: 0 }
      map[k].count++
      map[k].total += r.montoAbs
    })
    return Object.values(map).sort((a, b) => b.total - a.total)
  }, [data])

  // Distribución por tipo de comprobante
  const byTipoComp = useMemo(() => {
    const map = {}
    data.forEach(r => {
      const k = r.tipoComp || 'Sin tipo'
      if (!map[k]) map[k] = { name: k, count: 0 }
      map[k].count++
    })
    return Object.values(map).sort((a, b) => b.count - a.count)
  }, [data])

  // Distribución de montos (histograma)
  const histogram = useMemo(() => {
    const egresos = data.filter(r => r.esEgreso).map(r => r.montoAbs)
    if (!egresos.length) return []
    const max = Math.max(...egresos)
    const buckets = 10
    const size = max / buckets
    const hist = Array.from({ length: buckets }, (_, i) => ({
      label: `${fmt(i * size)}–${fmt((i + 1) * size)}`,
      count: 0,
      from: i * size,
      to: (i + 1) * size,
    }))
    egresos.forEach(v => {
      const idx = Math.min(Math.floor(v / size), buckets - 1)
      hist[idx].count++
    })
    return hist
  }, [data])

  // Frecuencia diaria (transacciones por día de la semana)
  const byDow = useMemo(() => {
    const dow = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
    const counts = Array(7).fill(0)
    data.forEach(r => { if (r.fecha) counts[r.fecha.getDay()]++ })
    return dow.map((name, i) => ({ name, count: counts[i] }))
  }, [data])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>

        {/* Transacciones por tipo */}
        <Panel title="Transacciones por tipo de operación">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={byTipo.slice(0, 8)} layout="vertical" margin={{ top: 0, right: 60, bottom: 0, left: 100 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} width={95} />
              <Tooltip {...TT} formatter={(v, n) => [n === 'count' ? v : fmt(v), n === 'count' ? 'Cantidad' : 'Monto total']} />
              <Bar dataKey="count" fill="#1e3a5f" radius={[0,3,3,0]} name="count" />
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        {/* Frecuencia por día de la semana */}
        <Panel title="Frecuencia por día de la semana">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={byDow} margin={{ top: 5, right: 10, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip {...TT} formatter={v => [v, 'Transacciones']} />
              <Bar dataKey="count" radius={[3,3,0,0]}>
                {byDow.map((d, i) => (
                  <Cell key={i} fill={d.name === 'Sáb' || d.name === 'Dom' ? '#1e293b' : '#3b82f6'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      {/* Distribución de montos */}
      <Panel title="Distribución estadística de egresos" subtitle="Histograma de montos — identifica patrones y outliers">
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={histogram} margin={{ top: 5, right: 10, bottom: 20, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} angle={-20} dy={6} />
            <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip {...TT} formatter={v => [v, 'Transacciones']} />
            <Bar dataKey="count" radius={[3,3,0,0]}>
              {histogram.map((_, i) => (
                <Cell key={i} fill={i === histogram.length - 1 ? '#ef4444' : i >= histogram.length - 3 ? '#f59e0b' : '#1e3a5f'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div style={{ fontSize: 10, color: '#475569', marginTop: 4 }}>
          <span style={{ color: '#ef4444' }}>■ Outliers potenciales</span>
        </div>
      </Panel>

      {/* Anomalías */}
      <Panel title="Detección de anomalías" subtitle="Transacciones con Z-score > 2.5 — estadísticamente fuera del patrón">
        {anomalies.length === 0 ? (
          <div style={{ fontSize: 12, color: '#34d399', padding: '12px 0' }}>
            ✓ No se detectaron transacciones fuera del patrón estadístico normal.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr>
                  {['Fecha', 'Razón social', 'Centro de costos', 'Monto', 'Z-score', 'Tipo'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '6px 10px', color: '#64748b', fontWeight: 500, borderBottom: '0.5px solid #1e293b', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {anomalies.map((r, i) => (
                  <tr key={i} style={{ borderBottom: '0.5px solid #1e293b', background: i % 2 === 0 ? '#0a0e1a' : 'transparent' }}>
                    <td style={{ padding: '7px 10px', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                      {r.fecha ? format(r.fecha, 'dd MMM yy', { locale: es }) : '-'}
                    </td>
                    <td style={{ padding: '7px 10px', color: '#f1f5f9' }}>{r.razonSocial}</td>
                    <td style={{ padding: '7px 10px', color: '#94a3b8' }}>{r.centroCostos}</td>
                    <td style={{ padding: '7px 10px', color: '#f87171', fontWeight: 500 }}>{fmt(r.montoAbs)}</td>
                    <td style={{ padding: '7px 10px' }}>
                      <span style={{
                        background: r.zScore > 4 ? '#450a0a' : '#451a03',
                        color: r.zScore > 4 ? '#f87171' : '#fcd34d',
                        fontSize: 10, padding: '2px 7px', borderRadius: 10,
                      }}>
                        {r.zScore.toFixed(1)}σ
                      </span>
                    </td>
                    <td style={{ padding: '7px 10px', color: '#64748b', fontSize: 11 }}>{r.tipo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}
