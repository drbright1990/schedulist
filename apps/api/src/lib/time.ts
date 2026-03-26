export function now(): Date {
  return new Date()
}

export function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

