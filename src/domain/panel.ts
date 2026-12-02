import type { CellMonthSummary } from "@/domain/closing-sheet"

export function averageAttendance(percents: Array<number | null>): number | null {
  const known = percents.filter((value): value is number => value !== null)
  if (known.length === 0) return null
  return Math.round(known.reduce((sum, value) => sum + value, 0) / known.length)
}

export function panelTotals(cells: CellMonthSummary[]): {
  members: number
  visitors: number
  attendance: number | null
} {
  return {
    members: cells.reduce((sum, cell) => sum + cell.memberCount, 0),
    visitors: cells.reduce((sum, cell) => sum + cell.visitorCount, 0),
    attendance: averageAttendance(cells.map((cell) => cell.indicators.attendancePercent)),
  }
}

export function rankCells(cells: CellMonthSummary[]): CellMonthSummary[] {
  return [...cells].sort((left, right) => {
    const a = left.indicators.attendancePercent
    const b = right.indicators.attendancePercent
    if (a === null && b === null) return left.name.localeCompare(right.name, "pt-BR")
    if (a === null) return 1
    if (b === null) return -1
    return b - a || left.name.localeCompare(right.name, "pt-BR")
  })
}
