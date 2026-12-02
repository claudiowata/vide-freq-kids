import type { CellType } from "@/domain/cell-type"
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
  pastorName: string
  discipuladoraName: string
  network: string
  hostName: string | null
  traineeName: string | null
  schedule: string | null
  startedOn: string | null
  multipliedOn: string | null
  memberCount: number
  visitorCount: number
  childrenMembers: number | null
  youthMembers: number | null
  weeks: Array<WeekCounts | null>
  indicators: MonthlyIndicators
  mothers: number
  fathers: number
  closed: boolean
  parallel: boolean | null
  color: string | null
  obreiraName: string | null
  lost: number | null
}

const WEEKDAY = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"]
const MONTH_ABBR = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"]
const MONTH_NAME = [
  "JANEIRO",
  "FEVEREIRO",
  "MARÇO",
  "ABRIL",
  "MAIO",
  "JUNHO",
  "JULHO",
  "AGOSTO",
  "SETEMBRO",
  "OUTUBRO",
  "NOVEMBRO",
  "DEZEMBRO",
]

export const SPREADSHEET_TYPE_LABEL: Record<CellType, string> = {
  kids: "Crianças",
  juvenis: "Juvenis",
  mista_juvenis: "C Mista J",
}

export const TYPE_FILLS: Record<CellType, string> = {
  kids: "FFFFFF00",
  juvenis: "FF70AD47",
  mista_juvenis: "FFFFC000",
}

/** Faixas de Qtd.Mem. O corte 7 e 10 está no PR: até 6, 7 a 9, 10 ou mais. */
export const MEMBER_SIZE_BANDS = [
  { label: "até 6", fill: "FFFFCCCC" },
  { label: "7 a 9", fill: "FF8DB3E2" },
  { label: "10 ou mais", fill: "FF00B050" },
] as const

export const COLOR_LABEL: Record<string, string> = {
  bege: "BEGE",
  azul: "AZUL",
  vermelha: "VERMELHA",
  verde: "VERDE",
}

export const COLOR_FILLS: Record<string, string> = {
  bege: "FF996600",
  azul: "FF0070C0",
  vermelha: "FFFF0000",
  verde: "FF92D050",
}

export function spreadsheetTypeLabel(cellType: string): string {
  if (cellType in SPREADSHEET_TYPE_LABEL) return SPREADSHEET_TYPE_LABEL[cellType as CellType]
  return cellType
}

export function memberSplit(
  cellType: string,
  memberCount: number,
): { children: number | null; youth: number | null } {
  if (cellType === "kids" || cellType === "Crianças") return { children: memberCount, youth: 0 }
  if (cellType === "juvenis" || cellType === "Juvenis") return { children: 0, youth: memberCount }
  return { children: null, youth: null }
}

export function sheetTabName(year: number, month: number): string {
  return `${MONTH_ABBR[month - 1] ?? "MES"}${year}`
}

export function sheetTitle(year: number, month: number): string {
  return `ACOMPANHAMENTO DE CÉLULAS ${MONTH_NAME[month - 1] ?? ""} ${year}`
}

export function scheduleLabel(weekday: number | null, time: string | null): string | null {
  const day = weekday === null || weekday < 0 || weekday > 6 ? "" : WEEKDAY[weekday]
  const clock = time ? time.slice(0, 5) : ""
  const label = [day, clock].filter(Boolean).join(" ")
  return label || null
}

export function brazilianDate(iso: string | null): string | null {
  if (!iso) return null
  const [year, month, day] = iso.slice(0, 10).split("-")
  if (!year || !month || !day) return null
  return `${day}/${month}/${year}`
}

export function colorLabel(value: string | null): string | null {
  if (!value) return null
  return COLOR_LABEL[value] ?? value
}

export const SHEET_HEADERS = [
  "Pastora",
  "Discipuladora",
  "Líder / Anfitrião",
  "Tipo / Dia e hora",
  "Início / LT",
  "Multiplicação",
  "Qtd.Mem / Crianças",
  "Juvenis",
  "Enviados p/ IE",
  "Juvenis batizados",
  "É projeto célula?",
  "Visitantes Evento Ponte",
  "Mãe convertida",
  "Pai convertido",
  "Classificação",
  "É paralela?",
  "Perdidos",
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
  "Média M",
  "%",
  "Média V",
] as const

export const WEEK_MEMBER_COLUMNS = [18, 20, 22, 24, 26]
export const WEEK_VISITOR_COLUMNS = [19, 21, 23, 25, 27]
export const COL = {
  members: 7,
  youth: 8,
  color: 15,
  averageM: 28,
  percent: 29,
  averageV: 30,
  notes: 31,
} as const

export function monthEndIso(year: number, month: number): string {
  const end = new Date(Date.UTC(year, month, 0))
  const day = String(end.getUTCDate()).padStart(2, "0")
  return `${year}-${String(month).padStart(2, "0")}-${day}`
}

export function summarizeCell(input: {
  cellId: string
  name: string
  cellType: string
  cellTypeSlug?: string
  leaderName: string
  pastorName?: string
  discipuladoraName?: string
  network?: string
  hostName?: string | null
  traineeName?: string | null
  schedule?: string | null
  startedOn?: string | null
  multipliedOn?: string | null
  parallel: boolean | null
  color: string | null
  monthEnd: string
  obreiraName?: string | null
  lost?: number | null
  reportedChildren?: number | null
  reportedYouth?: number | null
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
  const split = memberSplit(input.cellTypeSlug ?? input.cellType, memberCount)
  const childrenMembers = split.children ?? input.reportedChildren ?? null
  const youthMembers = split.youth ?? input.reportedYouth ?? null
  const closedByStatus =
    input.children.length > 0 &&
    input.children.every(
      (child) => child.evaluatedThrough !== null && child.evaluatedThrough >= input.monthEnd,
    )
  return {
    cellId: input.cellId,
    name: input.name,
    cellType: input.cellTypeSlug ? spreadsheetTypeLabel(input.cellTypeSlug) : input.cellType,
    leaderName: input.leaderName,
    pastorName: input.pastorName ?? "Sem pastora",
    discipuladoraName: input.discipuladoraName ?? "Sem discipuladora",
    network: input.network ?? "Radicais Kids",
    hostName: input.hostName ?? null,
    traineeName: input.traineeName ?? null,
    schedule: input.schedule ?? null,
    startedOn: input.startedOn ?? null,
    multipliedOn: input.multipliedOn ?? null,
    memberCount,
    visitorCount,
    childrenMembers,
    youthMembers,
    obreiraName: input.obreiraName ?? null,
    lost: input.lost ?? null,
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

export function faixaIsConsistent(
  children: number | null,
  youth: number | null,
  members: number,
): boolean {
  if (children === null || youth === null) return true
  return children >= 0 && youth >= 0 && children + youth === members
}

export function perdidosIsValid(value: number | null): boolean {
  return value === null || (Number.isInteger(value) && value >= 0)
}

export function sheetShowsObreira(cells: Array<{ obreiraName: string | null }>): boolean {
  return cells.some((cell) => Boolean(cell.obreiraName))
}

export function yesNo(value: boolean | null): string | null {
  if (value === null) return null
  return value ? "Sim" : "Não"
}
