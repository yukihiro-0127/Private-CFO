// ─── Formatting helpers ───────────────────────────────────────────────────────

export function fmtYen(n: number | null | undefined): string {
  if (n == null || isNaN(n)) return '―'
  const abs = Math.abs(n)
  if (abs >= 100_000_000) return (n < 0 ? '-' : '') + (abs / 100_000_000).toFixed(1) + '億円'
  if (abs >= 10_000) return (n < 0 ? '-' : '') + (abs / 10_000).toFixed(1) + '万円'
  return (n < 0 ? '-' : '') + abs.toLocaleString('ja-JP') + '円'
}

export function fmtNum(n: number | null | undefined, decimals = 0): string {
  if (n == null || isNaN(n)) return '―'
  return new Intl.NumberFormat('ja-JP', { maximumFractionDigits: decimals }).format(n)
}

export function fmtPct(n: number | null | undefined): string {
  if (n == null || isNaN(n)) return '―'
  return (n >= 0 ? '+' : '') + n.toFixed(1) + '%'
}

export function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function thisMonth(): string {
  return new Date().toISOString().slice(0, 7)
}

export function monthLabel(m: string): string {
  const [y, mo] = m.split('-')
  return `${y}年${parseInt(mo)}月`
}

export function daysSince(dateStr: string | null | undefined): number {
  if (!dateStr) return 999
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000)
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36)
}

export function prevMonthStr(month: string): string {
  const d = new Date(month + '-01')
  d.setMonth(d.getMonth() - 1)
  return d.toISOString().slice(0, 7)
}

export function nextMonthStr(month: string): string {
  const d = new Date(month + '-01')
  d.setMonth(d.getMonth() + 1)
  return d.toISOString().slice(0, 7)
}
