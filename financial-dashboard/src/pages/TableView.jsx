import React, { useState, useMemo } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { fmt } from '../utils/financialCalcs'

export default function TableView({ data }) {
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [filterCC, setFilterCC] = useState('all')
  const [sortField, setSortField] = useState('fecha')
  const [sortDir, setSortDir] = useState('desc')
  const [page, setPage] = useState(0)
  const PAGE_SIZE = 50

  const costCenters = useMemo(() => ['all', ...new Set(data.map(r => r.centroCostos).filter(Boolean))], [data])
  const tipos = useMemo(() => ['all', ...new Set(data.map(r => r.tipo).filter(Boolean))], [data])

  const filtered = useMemo(() => {
    let rows = data
    if (filterType === 'ingresos') rows = rows.filter(r => r.esIngreso)
    if (filterType === 'egresos') rows = rows.filter(r => r.esEgreso)
    if (filterCC !== 'all') rows = rows.filter(r => r.centroCostos === filterCC)
    if (search.trim()) {
      const q = search.toLowerCase()
      rows = rows.filter(r =>
        r.razonSocial?.toLowerCase().includes(q) ||
        r.descripcion?.toLowerCase().includes(q) ||
        r.descripcionOp?.toLowerCase().includes(q) ||
        r.centroCostos?.toLowerCase().includes(q) ||
        r.operacionNum?.toLowerCase().includes(q)
      )
    }
    return [...rows].sort((a, b) => {
      let va = a[sortField], vb = b[sortField]
      if (sortField === 'fecha') { va = va?.getTime() || 0; vb = vb?.getTime() || 0 }
      if (sortField === 'monto') { va = a.monto; vb = b.monto }
      if (sortDir === 'asc') return va > vb ? 1 : -1
      return va < vb ? 1 : -1
    })
  }, [data, search, filterType, filterCC, sortField, sortDir])

  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)

  const exportCSV = () => {
    const headers = ['Fecha', 'Descripción operación', 'Razón social', 'Centro de costos', 'Tipo', 'Monto', 'N° operación']
    const rows = filtered.map(r => [
      r.fecha ? format(r.fecha, 'dd/MM/yyyy') : '',
      r.descripcionOp,
      r.razonSocial,
      r.centroCostos,
      r.tipo,
      r.monto,
      r.operacionNum,
    ])
    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = 'transacciones.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  const handleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortField(field); setSortDir('desc') }
    setPage(0)
  }

  const SortIcon = ({ field }) => (
    <span style={{ marginLeft: 4, opacity: sortField === field ? 1 : 0.3, fontSize: 10 }}>
      {sortField === field ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}
    </span>
  )

  return (
    <div>
      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="search"
          placeholder="Buscar por razón social, descripción, CC…"
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(0) }}
          style={{ flex: '1 1 220px', minWidth: 180 }}
        />
        <select value={filterType} onChange={e => { setFilterType(e.target.value); setPage(0) }} style={{ minWidth: 130 }}>
          <option value="all">Todos los tipos</option>
          <option value="ingresos">Solo ingresos</option>
          <option value="egresos">Solo egresos</option>
        </select>
        <select value={filterCC} onChange={e => { setFilterCC(e.target.value); setPage(0) }} style={{ minWidth: 160 }}>
          {costCenters.map(cc => <option key={cc} value={cc}>{cc === 'all' ? 'Todos los CC' : cc}</option>)}
        </select>
        <button onClick={exportCSV} style={{
          padding: '6px 14px', borderRadius: 6, border: '0.5px solid #1e293b',
          background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontSize: 12, whiteSpace: 'nowrap',
        }}>
          ↓ Exportar CSV
        </button>
        <span style={{ fontSize: 11, color: '#475569', whiteSpace: 'nowrap' }}>
          {filtered.length.toLocaleString('es-PE')} registros
        </span>
      </div>

      {/* Table */}
      <div style={{ background: '#111827', border: '0.5px solid #1e293b', borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: '#0f1923' }}>
                {[
                  { label: 'Fecha', field: 'fecha' },
                  { label: 'Razón social', field: 'razonSocial' },
                  { label: 'Descripción', field: 'descripcionOp' },
                  { label: 'Centro de costos', field: 'centroCostos' },
                  { label: 'Tipo', field: 'tipo' },
                  { label: 'Monto', field: 'monto' },
                  { label: 'N° Op', field: 'operacionNum' },
                ].map(col => (
                  <th
                    key={col.field}
                    onClick={() => handleSort(col.field)}
                    style={{
                      textAlign: 'left', padding: '8px 12px', color: '#64748b', fontWeight: 500,
                      borderBottom: '0.5px solid #1e293b', cursor: 'pointer', whiteSpace: 'nowrap',
                      userSelect: 'none',
                    }}
                  >
                    {col.label}<SortIcon field={col.field} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginated.map((r, i) => (
                <tr key={i} style={{ borderBottom: '0.5px solid #1e293b', background: i % 2 === 0 ? 'transparent' : '#0a0f1a' }}>
                  <td style={{ padding: '7px 12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                    {r.fecha ? format(r.fecha, 'dd MMM yy', { locale: es }) : '-'}
                  </td>
                  <td style={{ padding: '7px 12px', color: '#f1f5f9', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {r.razonSocial}
                  </td>
                  <td style={{ padding: '7px 12px', color: '#94a3b8', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {r.descripcionOp}
                  </td>
                  <td style={{ padding: '7px 12px' }}>
                    <span style={{ background: '#1e293b', color: '#94a3b8', fontSize: 10, padding: '2px 8px', borderRadius: 10 }}>
                      {r.centroCostos}
                    </span>
                  </td>
                  <td style={{ padding: '7px 12px', color: '#475569', fontSize: 11 }}>{r.tipo}</td>
                  <td style={{ padding: '7px 12px', fontWeight: 500, whiteSpace: 'nowrap', color: r.esIngreso ? '#34d399' : '#f87171' }}>
                    {r.esIngreso ? '+' : '-'}{fmt(r.montoAbs)}
                  </td>
                  <td style={{ padding: '7px 12px', color: '#475569', fontSize: 11 }}>{r.operacionNum}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderTop: '0.5px solid #1e293b' }}>
          <span style={{ fontSize: 11, color: '#475569' }}>
            Página {page + 1} de {totalPages} ({filtered.length.toLocaleString('es-PE')} registros)
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={() => setPage(0)} disabled={page === 0} style={btnStyle(page === 0)}>«</button>
            <button onClick={() => setPage(p => p - 1)} disabled={page === 0} style={btnStyle(page === 0)}>‹</button>
            <button onClick={() => setPage(p => p + 1)} disabled={page >= totalPages - 1} style={btnStyle(page >= totalPages - 1)}>›</button>
            <button onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1} style={btnStyle(page >= totalPages - 1)}>»</button>
          </div>
        </div>
      </div>
    </div>
  )
}

const btnStyle = (disabled) => ({
  padding: '4px 10px', borderRadius: 5, border: '0.5px solid #1e293b',
  background: 'transparent', color: disabled ? '#334155' : '#94a3b8',
  cursor: disabled ? 'default' : 'pointer', fontSize: 12,
})
