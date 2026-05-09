import { useState, useEffect, useCallback } from 'react'
import Papa from 'papaparse'

// ============================================================
// CONFIGURACIÓN — CAMBIA SOLO ESTA URL
// Pasos:
// 1. Abre tu Google Sheet
// 2. Archivo > Compartir > Publicar en la web
// 3. Selecciona "Hoja1" y formato "Valores separados por comas (.csv)"
// 4. Copia la URL y pégala en .env como VITE_GOOGLE_SHEETS_URL
// ============================================================
const SHEETS_URL = import.meta.env.VITE_GOOGLE_SHEETS_URL || ''
const REFRESH_INTERVAL = parseInt(import.meta.env.VITE_REFRESH_INTERVAL || '300000')

// Mapeo de columnas — ajusta si tus headers difieren
const COL_MAP = {
  fecha: 'Fecha',
  fechaValuta: 'Fecha valuta',
  descripcionOp: 'Descripción operación',
  monto: 'Monto',
  operacionNum: 'Operación - Número',
  tipo: 'TIPO',
  tipoComp: 'TIPO COMP',
  serie: 'SERIE',
  numero: 'NÚMERO',
  razonSocial: 'RAZÓN SOCIAL',
  descripcion: 'DESCRIPCIÓN',
  centroCostos: 'CENTRO DE COSTOS',
}

function parseAmount(val) {
  if (!val) return 0
  const cleaned = String(val).replace(/[^\d.,\-]/g, '').replace(',', '.')
  return parseFloat(cleaned) || 0
}

function parseDate(val) {
  if (!val) return null
  // Intenta múltiples formatos: DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD
  const parts = String(val).split(/[\/\-]/)
  if (parts.length === 3) {
    const [a, b, c] = parts
    if (c.length === 4) return new Date(`${c}-${b.padStart(2,'0')}-${a.padStart(2,'0')}`)
    if (a.length === 4) return new Date(`${a}-${b.padStart(2,'0')}-${c.padStart(2,'0')}`)
  }
  return new Date(val)
}

export function useGoogleSheets() {
  const [data, setData] = useState([])
  const [rawData, setRawData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchData = useCallback(async () => {
    if (!SHEETS_URL) {
      // Carga datos de demostración si no hay URL configurada
      setData(generateDemoData())
      setRawData(generateDemoData())
      setLoading(false)
      setLastUpdated(new Date())
      return
    }

    try {
      const res = await fetch(`${SHEETS_URL}&cachebust=${Date.now()}`)
      if (!res.ok) throw new Error(`Error HTTP ${res.status}`)
      const text = await res.text()

      Papa.parse(text, {
        header: true,
        skipEmptyLines: true,
        complete: ({ data: rows }) => {
          const parsed = rows
            .map((row) => {
              const monto = parseAmount(row[COL_MAP.monto])
              const fecha = parseDate(row[COL_MAP.fecha])
              const fechaValuta = parseDate(row[COL_MAP.fechaValuta])
              return {
                fecha,
                fechaValuta,
                descripcionOp: row[COL_MAP.descripcionOp] || '',
                monto,
                esEgreso: monto < 0,
                esIngreso: monto > 0,
                montoAbs: Math.abs(monto),
                operacionNum: row[COL_MAP.operacionNum] || '',
                tipo: row[COL_MAP.tipo] || '',
                tipoComp: row[COL_MAP.tipoComp] || '',
                serie: row[COL_MAP.serie] || '',
                numero: row[COL_MAP.numero] || '',
                razonSocial: row[COL_MAP.razonSocial] || 'Sin especificar',
                descripcion: row[COL_MAP.descripcion] || '',
                centroCostos: row[COL_MAP.centroCostos] || 'Sin asignar',
                raw: row,
              }
            })
            .filter((r) => r.fecha && !isNaN(r.fecha))

          setData(parsed)
          setRawData(parsed)
          setLastUpdated(new Date())
          setError(null)
        },
        error: (err) => setError(err.message),
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, REFRESH_INTERVAL)
    return () => clearInterval(interval)
  }, [fetchData])

  return { data, rawData, loading, error, lastUpdated, refresh: fetchData }
}

// ============================================================
// DATOS DE DEMOSTRACIÓN — para previsualizar sin Google Sheets
// ============================================================
function generateDemoData() {
  const providers = [
    'Servicios Generales S.A.C.',
    'Logística Express Peru',
    'Tech Solutions EIRL',
    'Consultora Andina S.A.',
    'Suministros del Sur',
    'Marketing Digital Pro',
    'Mantenimiento Integral',
    'Transportes Lima Norte',
    'Distribuidora Central',
    'Telecomunicaciones SAC',
  ]
  const costCenters = [
    'Operaciones',
    'Administración',
    'Comercial',
    'TI',
    'RRHH',
    'Logística',
    'Marketing',
  ]
  const tipos = ['PAGO', 'COBRO', 'TRANSFERENCIA', 'NOTA DE DÉBITO', 'NOTA DE CRÉDITO']
  const rows = []

  for (let d = 0; d < 180; d++) {
    const date = new Date(2024, 5, 1)
    date.setDate(date.getDate() + d)
    const numTx = Math.floor(Math.random() * 8) + 2
    for (let t = 0; t < numTx; t++) {
      const isEgreso = Math.random() > 0.3
      const monto = isEgreso
        ? -(Math.floor(Math.random() * 45000) + 1000)
        : Math.floor(Math.random() * 80000) + 5000
      rows.push({
        fecha: new Date(date),
        fechaValuta: new Date(date.getTime() + 86400000),
        descripcionOp: tipos[Math.floor(Math.random() * tipos.length)],
        monto,
        esEgreso: monto < 0,
        esIngreso: monto > 0,
        montoAbs: Math.abs(monto),
        operacionNum: `OP-${Math.floor(Math.random() * 90000) + 10000}`,
        tipo: tipos[Math.floor(Math.random() * tipos.length)],
        tipoComp: 'COMPROBANTE',
        serie: 'F001',
        numero: String(Math.floor(Math.random() * 9000) + 1000),
        razonSocial: providers[Math.floor(Math.random() * providers.length)],
        descripcion: 'Servicio mensual',
        centroCostos: costCenters[Math.floor(Math.random() * costCenters.length)],
        raw: {},
      })
    }
  }
  return rows
}
