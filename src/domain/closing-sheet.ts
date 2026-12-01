import type { ChildStatus } from "@/domain/child-status"
import {
  monthlyIndicators,
  weekCountsFromCall,
  type CallMark,
  type MonthlyIndicators,
  type WeekCounts,
} from "@/domain/monthly-closing"
import { weekOfMonth } from "@/domain/presence-weeks"

export interface CellMonthSummary {
  cellId: string
  name: string
  cellType: string
  leaderName: string
  memberCount: number
  visitorCount: number
  weeks: Array<WeekCounts | null>
  indicators: MonthlyIndicators
  mothers: number
  fathers: number
  closed: boolean
  parallel: boolean | null
  color: string | null
}

export const SHEET_HEADERS = [
  "Célula",
  "Tipo",
  "Líder",
  "Membros",
  "S1 M",
  "S1 V",
  "S2 M",
  "S2 V",
  "S3 M",
  "S3 V",
  "S4 M",
  "S4 V",
  "S5 M",
  "S5 V",
  "M",
  "%",
  "V",
  "Mães convertidas",
  "Pais convertidos",
  "Enviados para o Encontro",
  "Jovens batizados",
  "Projeto célula",
  "Visitantes no Evento Ponte",
  "Paralela",
  "Cor",
  "Observações",
] as const

export function monthEndIso(year: number, month: number): string {
  const end = new Date(Date.UTC(year, month, 0))
  const day = String(end.getUTCDate()).padStart(2, "0")
  return `${year}-${String(month).padStart(2, "0")}-${day}`
}

export function summarizeCell(input: {
  cellId: string
  name: string
  cellType: string
  leaderName: string
  parallel: boolean | null
  color: string | null
  monthEnd: string
  children: Array<{
    id: string
    status: ChildStatus
    motherConverted: boolean
    fatherConverted: boolean
    evaluatedThrough: string | null
  }>
  marks: Array<{ childId: string; heldOn: string; choice: CallMark["choice"] }>
  closedOn: string | null
}): CellMonthSummary {
  const status = new Map(input.children.map((child) => [child.id, child.status]))
  const byWeek: CallMark[][] = [[], [], [], [], []]
  for (const mark of input.marks) {
    const childStatus = status.get(mark.childId)
    if (!childStatus) continue
    const week = weekOfMonth(mark.heldOn) - 1
    byWeek[week]?.push({ status: childStatus, choice: mark.choice })
  }
  const weeks = byWeek.map((marks) => (marks.length === 0 ? null : weekCountsFromCall(marks)))
  const memberCount = input.children.filter((child) => child.status === "membro").length
  const visitorCount = input.children.filter((child) => child.status === "visitante").length
  const closedByStatus =
    input.children.length > 0 &&
    input.children.every(
      (child) => child.evaluatedThrough !== null && child.evaluatedThrough >= input.monthEnd,
    )
  return {
    cellId: input.cellId,
    name: input.name,
    cellType: input.cellType,
    leaderName: input.leaderName,
    memberCount,
    visitorCount,
    weeks,
    indicators: monthlyIndicators(
      weeks.filter((week): week is WeekCounts => week !== null),
      memberCount,
    ),
    mothers: input.children.filter((child) => child.motherConverted).length,
    fathers: input.children.filter((child) => child.fatherConverted).length,
    closed: Boolean(input.closedOn) || closedByStatus,
    parallel: input.parallel,
    color: input.color,
  }
}

export function summaryRow(
  summary: CellMonthSummary,
  extras: {
    sentToEncontro: number | null
    youthBaptized: number | null
    projectCell: boolean | null
    bridgeVisitors: number | null
    notes: string | null
  },
): Array<string | number | null> {
  const weekCells = summary.weeks.flatMap((week) => [week?.members ?? null, week?.visitors ?? null])
  return [
    summary.name,
    summary.cellType,
    summary.leaderName,
    summary.memberCount,
    ...weekCells,
    summary.indicators.membersAverage,
    summary.indicators.attendancePercent,
    summary.indicators.visitorsAverage,
    summary.mothers,
    summary.fathers,
    extras.sentToEncontro,
    extras.youthBaptized,
    extras.projectCell === null ? null : extras.projectCell ? "sim" : "não",
    extras.bridgeVisitors,
    summary.parallel === null ? null : summary.parallel ? "sim" : "não",
    summary.color,
    extras.notes,
  ]
}
