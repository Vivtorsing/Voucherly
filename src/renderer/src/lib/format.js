export function formatMoney(amount, symbol = '$') {
  const n = Number(amount) || 0
  return `${symbol}${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function formatDate(dateStr, pattern = 'MM/dd/yyyy') {
  if(!dateStr) return ''
  const [y, m, d] = dateStr.split('-')
  if(!y) return dateStr
  if(pattern === 'dd/MM/yyyy') return `${d}/${m}/${y}`
  if(pattern === 'yyyy-MM-dd') return `${y}-${m}-${d}`
  return `${m}/${d}/${y}`
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export function addDaysIso(dateStr, days) {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export const STATUS_OPTIONS = ['draft', 'pending', 'paid', 'loss']

export function statusLabel(status, t) {
  return t(`status.${status}`, status)
}
