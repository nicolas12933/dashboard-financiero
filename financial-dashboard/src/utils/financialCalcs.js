import { format, startOfMonth, endOfMonth, startOfWeek, eachMonthOfInterval, eachWeekOfInterval, eachDayOfInterval, isWithinInterval, subMonths } from 'date-fns'
import { es } from 'date-fns/locale'

export const fmt = (n, decimals = 0) => {
  if (n == null || isNaN(n)) return 'S/ 0'
  const abs = Math.abs(n)
  let str
  if (abs >= 1_000_000) str = (n / 1_000_000).toFixed(1) + 'M'
  else if (abs >= 1_000) str = (n / 1_000).toFixed(1) + 'K'
  else str = n.toFixed(decimals)
  return `S/ ${str}`
}

export const fmtFull = (n) =>
  new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 0 }).format(n)

export const pct = (n) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`

// ── KPIs principales ────────────────────────────────────────
export function calcKPIs(data) {
  const now = new Date()
  const thisMonth = { start: startOfMonth(now), end: endOfMonth(now) }
  const lastMonth = { start: startOfMonth(subMonths(now, 1)), end: endOfMonth(subMonths(now, 1)) }

  const inRange = (d, range) => isWithinInterval(d, range)

  const curIngresos = data.filter(r => r.esIngreso && inRange(r.fecha, thisMonth)).reduce((s, r) => s + r.monto, 0)
  const curEgresos = data.filter(r => r.esEgreso && inRange(r.fecha, thisMonth)).reduce((s, r) => s + r.montoAbs, 0)
  const prevIngresos = data.filter(r => r.esIngreso && inRange(r.fecha, lastMonth)).reduce((s, r) => s + r.monto, 0)
  const prevEgresos = data.filter(r => r.esEgreso && inRange(r.fecha, lastMonth)).reduce((s, r) => s + r.montoAbs, 0)

  const totalIngresos = data.filter(r => r.esIngreso).reduce((s, r) => s + r.monto, 0)
  const totalEgresos = data.filter(r => r.esEgreso).reduce((s, r) => s + r.montoAbs, 0)
  const flujoNeto = totalIngresos - totalEgresos

  // Burn rate: promedio diario de egresos en los últimos 30 días
  const last30 = { start: subMonths(now, 1), end: now }
  const burnRaw = data.filter(r => r.esEgreso && inRange(r.fecha, last30)).reduce((s, r) => s + r.montoAbs, 0)
  const burnRate = burnRaw / 30

  const varIngresos = prevIngresos ? ((curIngresos - prevIngresos) / prevIngresos) * 100 : 0
  const varEgresos = prevEgresos ? ((curEgresos - prevEgresos) / prevEgresos) * 100 : 0

  const numTx = data.length
  const ticketProm = totalEgresos / data.filter(r => r.esEgreso).length

  return {
    totalIngresos, totalEgresos, flujoNeto,
    curIngresos, curEgresos,
    varIngresos, varEgresos,
    burnRate, numTx, ticketProm,
    margin: totalIngresos > 0 ? ((flujoNeto / totalIngresos) * 100) : 0,
  }
}

// ── Flujo mensual ───────────────────────────────────────────
export function calcMonthlyFlow(data) {
  if (!data.length) return []
  const dates = data.map(r => r.fecha).filter(Boolean)
  const minDate = new Date(Math.min(...dates))
  const maxDate = new Date(Math.max(...dates))
  const months = eachMonthOfInterval({ start: startOfMonth(minDate), end: startOfMonth(maxDate) })

  return months.map(month => {
    const range = { start: startOfMonth(month), end: endOfMonth(month) }
    const inRows = data.filter(r => r.esIngreso && isWithinInterval(r.fecha, range))
    const outRows = data.filter(r => r.esEgreso && isWithinInterval(r.fecha, range))
    const ingresos = inRows.reduce((s, r) => s + r.monto, 0)
    const egresos = outRows.reduce((s, r) => s + r.montoAbs, 0)
    return {
      mes: format(month, 'MMM yy', { locale: es }),
      mesLabel: format(month, 'MMMM yyyy', { locale: es }),
      ingresos,
      egresos,
      neto: ingresos - egresos,
      numTx: inRows.length + outRows.length,
    }
  })
}

// ── Flujo diario ────────────────────────────────────────────
export function calcDailyFlow(data, days = 60) {
  const now = new Date()
  const from = new Date(now.getTime() - days * 86400000)
  const filtered = data.filter(r => r.fecha >= from)
  if (!filtered.length) return []

  const dayMap = {}
  filtered.forEach(r => {
    const key = format(r.fecha, 'yyyy-MM-dd')
    if (!dayMap[key]) dayMap[key] = { ingresos: 0, egresos: 0 }
    if (r.esIngreso) dayMap[key].ingresos += r.monto
    if (r.esEgreso) dayMap[key].egresos += r.montoAbs
  })

  return Object.entries(dayMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, vals]) => ({
      date,
      label: format(new Date(date + 'T00:00:00'), 'd MMM', { locale: es }),
      ...vals,
      neto: vals.ingresos - vals.egresos,
    }))
}

// ── Heatmap ─────────────────────────────────────────────────
export function calcHeatmap(data) {
  const map = {}
  data.forEach(r => {
    if (!r.fecha) return
    const key = format(r.fecha, 'yyyy-MM-dd')
    map[key] = (map[key] || 0) + r.montoAbs
  })
  const vals = Object.values(map)
  const max = Math.max(...vals)
  return Object.entries(map).map(([date, total]) => ({
    date,
    total,
    intensity: max > 0 ? total / max : 0,
  }))
}

// ── Proveedores ─────────────────────────────────────────────
export function calcProviders(data, top = 15) {
  const map = {}
  data.filter(r => r.esEgreso).forEach(r => {
    const key = r.razonSocial
    if (!map[key]) map[key] = { name: key, total: 0, count: 0 }
    map[key].total += r.montoAbs
    map[key].count++
  })
  const sorted = Object.values(map).sort((a, b) => b.total - a.total)
  const totalAll = sorted.reduce((s, p) => s + p.total, 0)
  return sorted.slice(0, top).map(p => ({
    ...p,
    pct: totalAll > 0 ? (p.total / totalAll) * 100 : 0,
    ticketProm: p.count > 0 ? p.total / p.count : 0,
  }))
}

// ── Centros de costos ────────────────────────────────────────
export function calcCostCenters(data) {
  const now = new Date()
  const thisMo = { start: startOfMonth(now), end: endOfMonth(now) }
  const prevMo = { start: startOfMonth(subMonths(now, 1)), end: endOfMonth(subMonths(now, 1)) }

  const mapCur = {}, mapPrev = {}
  data.filter(r => r.esEgreso).forEach(r => {
    const key = r.centroCostos
    if (isWithinInterval(r.fecha, thisMo)) mapCur[key] = (mapCur[key] || 0) + r.montoAbs
    if (isWithinInterval(r.fecha, prevMo)) mapPrev[key] = (mapPrev[key] || 0) + r.montoAbs
  })

  const total = Object.values(mapCur).reduce((s, v) => s + v, 0)
  return Object.entries(mapCur)
    .sort(([, a], [, b]) => b - a)
    .map(([name, cur]) => {
      const prev = mapPrev[name] || 0
      const varPct = prev > 0 ? ((cur - prev) / prev) * 100 : 0
      return { name, cur, prev, varPct, pct: total > 0 ? (cur / total) * 100 : 0 }
    })
}

// ── Pareto 80/20 ─────────────────────────────────────────────
export function calcPareto(data) {
  const providers = calcProviders(data, 30)
  const total = providers.reduce((s, p) => s + p.total, 0)
  let accum = 0
  return providers.map(p => {
    accum += p.total
    return { ...p, accumPct: (accum / total) * 100 }
  })
}

// ── Detección de anomalías (Z-score) ────────────────────────
export function detectAnomalies(data, threshold = 2.5) {
  const egresos = data.filter(r => r.esEgreso)
  if (egresos.length < 5) return []

  const amounts = egresos.map(r => r.montoAbs)
  const mean = amounts.reduce((s, v) => s + v, 0) / amounts.length
  const std = Math.sqrt(amounts.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / amounts.length)

  return egresos
    .map(r => ({ ...r, zScore: std > 0 ? (r.montoAbs - mean) / std : 0 }))
    .filter(r => r.zScore > threshold)
    .sort((a, b) => b.zScore - a.zScore)
    .slice(0, 10)
}

// ── Insights automáticos ─────────────────────────────────────
export function generateInsights(data) {
  const insights = []
  const kpis = calcKPIs(data)
  const centers = calcCostCenters(data)
  const providers = calcProviders(data, 5)
  const anomalies = detectAnomalies(data)

  // Concentración de proveedores
  const top3pct = providers.slice(0, 3).reduce((s, p) => s + p.pct, 0)
  if (top3pct > 50) {
    insights.push({
      type: 'warning',
      title: 'Alta concentración de proveedores',
      text: `Los 3 principales proveedores representan el ${top3pct.toFixed(0)}% de los egresos — riesgo de dependencia.`,
    })
  }

  // Centros con mayor variación
  centers.filter(c => Math.abs(c.varPct) > 25).forEach(c => {
    insights.push({
      type: c.varPct > 0 ? 'alert' : 'positive',
      title: `${c.name} ${c.varPct > 0 ? 'aumentó' : 'disminuyó'} ${Math.abs(c.varPct).toFixed(0)}%`,
      text: `Gasto MoM: ${fmt(c.prev)} → ${fmt(c.cur)} vs mes anterior.`,
    })
  })

  // Anomalías
  if (anomalies.length > 0) {
    insights.push({
      type: 'alert',
      title: `${anomalies.length} transacciones fuera del patrón`,
      text: `Monto más alto atípico: ${fmt(anomalies[0].montoAbs)} (${anomalies[0].razonSocial})`,
    })
  }

  // Burn rate
  if (kpis.burnRate > 0) {
    insights.push({
      type: 'info',
      title: 'Burn rate diario',
      text: `Promedio de egresos últimos 30d: ${fmt(kpis.burnRate)}/día. Tendencia mensual: ${fmt(kpis.burnRate * 30)}.`,
    })
  }

  // Flujo neto
  if (kpis.flujoNeto > 0) {
    insights.push({
      type: 'positive',
      title: 'Posición de caja positiva',
      text: `Flujo neto acumulado: ${fmt(kpis.flujoNeto)} (margen ${kpis.margin.toFixed(1)}%).`,
    })
  }

  return insights.slice(0, 6)
}
