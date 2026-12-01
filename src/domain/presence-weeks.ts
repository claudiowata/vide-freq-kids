export interface WeekPresence {
  label: string
  present: number
}

export function weekOfMonth(isoDate: string): number {
  const day = Number(isoDate.slice(8, 10))
  if (!Number.isInteger(day) || day < 1) return 1
  return Math.min(5, Math.ceil(day / 7))
}

export function countPresentByWeek(rows: { heldOn: string; present: boolean }[]): WeekPresence[] {
  const counts = [0, 0, 0, 0, 0]
  for (const row of rows) {
    if (!row.present) continue
    counts[weekOfMonth(row.heldOn) - 1] += 1
  }
  return counts.map((present, index) => ({ label: `Semana ${index + 1}`, present }))
}

export function hasPresence(weeks: WeekPresence[]): boolean {
  return weeks.some((week) => week.present > 0)
}
