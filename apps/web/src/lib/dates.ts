export function parseIsoDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const parts = value.split('-')
  if (parts.length !== 3) return null
  const y = Number(parts[0])
  const m = Number(parts[1])
  const d = Number(parts[2])
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (Number.isNaN(dt.getTime())) return null
  return dt
}

export function formatIsoDate(date: Date): string {
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(date: Date, days: number): Date {
  const dt = new Date(date.getTime())
  dt.setUTCDate(dt.getUTCDate() + days)
  return dt
}

export function dateRange(startIso: string, endIso: string): string[] {
  const start = parseIsoDate(startIso)
  const end = parseIsoDate(endIso)
  if (!start || !end) return []
  if (start > end) return []
  const dates: string[] = []
  let cur = start
  while (cur <= end) {
    dates.push(formatIsoDate(cur))
    cur = addDays(cur, 1)
  }
  return dates
}

export function formatShortDate(iso: string): string {
  const d = parseIsoDate(iso)
  if (!d) return iso
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: '2-digit', timeZone: 'UTC' })
}
