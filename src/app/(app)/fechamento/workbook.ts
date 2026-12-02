import ExcelJS from "exceljs"
import {
  COL,
  COLOR_FILLS,
  SHEET_HEADERS,
  TYPE_FILLS,
  WEEK_MEMBER_COLUMNS,
  WEEK_VISITOR_COLUMNS,
  brazilianDate,
  colorLabel,
  sheetTabName,
  sheetTitle,
  yesNo,
  type CellMonthSummary,
} from "@/domain/closing-sheet"
import type { CellType } from "@/domain/cell-type"

export interface SheetExtras {
  sentToEncontro: number | null
  youthBaptized: number | null
  projectCell: boolean | null
  bridgeVisitors: number | null
  notes: string | null
}

const GRAY = "FFD9D9D9"
const HEADER_FILL = "FF682A86"
const OFFICIAL_LAST = COL.averageV

function columnName(index: number): string {
  let n = index
  let name = ""
  while (n > 0) {
    const rem = (n - 1) % 26
    name = String.fromCharCode(65 + rem) + name
    n = Math.floor((n - 1) / 26)
  }
  return name
}

function ref(column: number, row: number): string {
  return `${columnName(column)}${row}`
}

function listRefs(column: number, rows: number[]): string {
  return rows.map((row) => ref(column, row)).join(",")
}

function averageFormula(columns: number[], row: number): string {
  const cells = columns.map((column) => ref(column, row)).join(",")
  return `IFERROR(AVERAGE(${cells}),"")`
}

function fill(argb: string): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb } }
}

function typeFill(label: string): string | null {
  if (label === "Crianças") return TYPE_FILLS.kids
  if (label === "Juvenis") return TYPE_FILLS.juvenis
  if (label === "C Mista J") return TYPE_FILLS.mista_juvenis
  return null
}

function typeKey(label: string): CellType | null {
  if (label === "Crianças") return "kids"
  if (label === "Juvenis") return "juvenis"
  if (label === "C Mista J") return "mista_juvenis"
  return null
}

export async function workbookBuffer(input: {
  year: number
  month: number
  network: string
  cells: CellMonthSummary[]
  extras: Map<string, SheetExtras>
}): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = "Vide Freq Kids"
  const sheet = workbook.addWorksheet(sheetTabName(input.year, input.month), {
    views: [{ state: "frozen", xSplit: 3, ySplit: 5 }],
    pageSetup: {
      orientation: "landscape",
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
    },
    properties: { defaultRowHeight: 18 },
  })
  sheet.pageSetup.horizontalCentered = true

  const ordered = [...input.cells].sort((left, right) => {
    const pastor = left.pastorName.localeCompare(right.pastorName, "pt-BR")
    if (pastor !== 0) return pastor
    const discipuladora = left.discipuladoraName.localeCompare(right.discipuladoraName, "pt-BR")
    if (discipuladora !== 0) return discipuladora
    return left.leaderName.localeCompare(right.leaderName, "pt-BR")
  })

  sheet.mergeCells(1, 1, 1, 15)
  sheet.getCell(1, 1).value = sheetTitle(input.year, input.month)
  sheet.getCell(1, 1).font = { name: "Arial", bold: true, size: 16, color: { argb: "FF3E145C" } }
  sheet.getCell(1, 16).value = `REDE: ${input.network || "Radicais Kids"}`
  sheet.getCell(1, 16).font = { name: "Arial", bold: true, size: 12 }

  sheet.mergeCells(2, 1, 2, OFFICIAL_LAST)
  sheet.getCell(2, 1).value = "FAVOR NUNCA PREENCHER NA COR CINZA"
  sheet.getCell(2, 1).font = { name: "Arial", bold: true, color: { argb: "FF000000" } }
  sheet.getCell(2, 1).fill = fill(GRAY)

  sheet.mergeCells(3, 1, 3, OFFICIAL_LAST)
  sheet.getCell(3, 1).value =
    "Cor da célula (não é a faixa de tamanho): BEGE recém-aberta (1 mês ou embrião); AZUL normal/saudável (líder, LT, lugar comporta); VERMELHA com problemas (fechou, líder saiu ou mudou, sem LT, anfitrião saiu, pronta para multiplicar sem auxiliar); VERDE pronta para multiplicar (líder e LT, casa para a nova, anfitrião)."
  sheet.getCell(3, 1).font = { name: "Arial", size: 9 }
  sheet.getCell(3, 1).alignment = { wrapText: true, vertical: "middle" }
  sheet.getRow(3).height = 32

  sheet.mergeCells(4, 1, 4, OFFICIAL_LAST)
  sheet.getCell(4, 1).value =
    "Qtd.Mem: até 6 rosa, 7 a 9 azul, 10 ou mais verde. Tipo: Crianças amarelo, Juvenis verde, C Mista J laranja. Essas cores não são a classificação da célula."
  sheet.getCell(4, 1).font = { name: "Arial", size: 9 }

  SHEET_HEADERS.forEach((header, index) => {
    const cell = sheet.getCell(5, index + 1)
    cell.value = header
    cell.font = { name: "Arial", bold: true, color: { argb: "FFFFFFFF" }, size: 9 }
    cell.fill = fill(HEADER_FILL)
    cell.alignment = { wrapText: true, vertical: "middle", horizontal: "center" }
  })
  sheet.getRow(5).height = 30
  sheet.getColumn(COL.notes).width = 28
  const notesHeader = sheet.getCell(5, COL.notes)
  notesHeader.value = "Observações (fora do modelo)"
  notesHeader.font = { name: "Arial", italic: true, size: 9, color: { argb: "FF5C4578" } }

  const topRows: number[] = []
  const bottomRows: number[] = []
  ordered.forEach((cell, index) => {
    const top = 6 + index * 2
    const bottom = top + 1
    topRows.push(top)
    bottomRows.push(bottom)
    const extra = input.extras.get(cell.cellId)
    writePair(sheet, top, bottom, cell, extra ?? null)
  })

  if (ordered.length > 0) {
    mergeGroups(sheet, ordered, topRows)
    addSizeFormatting(sheet, topRows)
    addColorFormatting(sheet, topRows)
    writeFooter(sheet, topRows, bottomRows, ordered)
  }

  for (let column = 1; column <= COL.notes; column += 1) {
    sheet.getColumn(column).width = column <= 2 ? 6 : 14
    sheet.getColumn(column).font = { name: "Arial", size: 10 }
  }
  sheet.getColumn(1).width = 8
  sheet.getColumn(2).width = 8

  const buffer = await workbook.xlsx.writeBuffer()
  return new Uint8Array(buffer)
}

function writePair(
  sheet: ExcelJS.Worksheet,
  top: number,
  bottom: number,
  cell: CellMonthSummary,
  extra: SheetExtras | null,
) {
  const gray = (row: number, column: number) => {
    const target = sheet.getCell(row, column)
    target.fill = fill(GRAY)
    target.font = { name: "Arial", color: { argb: "FF595959" } }
  }

  sheet.getCell(top, 3).value = cell.leaderName
  sheet.getCell(bottom, 3).value = cell.hostName
  sheet.getCell(top, 4).value = cell.cellType
  const typePaint = typeFill(cell.cellType)
  if (typePaint) sheet.getCell(top, 4).fill = fill(typePaint)
  sheet.getCell(bottom, 4).value = cell.schedule
  sheet.getCell(top, 5).value = brazilianDate(cell.startedOn)
  sheet.getCell(bottom, 5).value = cell.traineeName
  sheet.getCell(top, 6).value = brazilianDate(cell.multipliedOn)
  sheet.getCell(top, COL.members).value = cell.memberCount
  sheet.getCell(bottom, COL.members).value = cell.childrenMembers
  sheet.getCell(bottom, COL.youth).value = cell.youthMembers
  sheet.getCell(top, 9).value = extra?.sentToEncontro ?? null
  sheet.getCell(top, 10).value = extra?.youthBaptized ?? null
  sheet.getCell(top, 11).value = yesNo(extra?.projectCell ?? null)
  sheet.getCell(top, 12).value = extra?.bridgeVisitors ?? null
  sheet.getCell(top, 13).value = cell.mothers
  sheet.getCell(top, 14).value = cell.fathers
  sheet.getCell(top, COL.color).value = colorLabel(cell.color)
  sheet.getCell(top, 16).value = yesNo(cell.parallel)
  sheet.getCell(top, 17).value = null

  cell.weeks.forEach((week, weekIndex) => {
    sheet.getCell(top, WEEK_MEMBER_COLUMNS[weekIndex]).value = week?.members ?? null
    sheet.getCell(top, WEEK_VISITOR_COLUMNS[weekIndex]).value = week?.visitors ?? null
  })

  const averageM = sheet.getCell(top, COL.averageM)
  averageM.value = { formula: averageFormula(WEEK_MEMBER_COLUMNS, top) }
  gray(top, COL.averageM)
  const percent = sheet.getCell(top, COL.percent)
  percent.value = {
    formula: `IF(${ref(COL.members, top)}=0,"",${ref(COL.averageM, top)}/${ref(COL.members, top)})`,
  }
  percent.numFmt = "0%"
  gray(top, COL.percent)
  const averageV = sheet.getCell(top, COL.averageV)
  averageV.value = { formula: averageFormula(WEEK_VISITOR_COLUMNS, top) }
  gray(top, COL.averageV)

  if (extra?.notes) sheet.getCell(top, COL.notes).value = extra.notes

  for (let column = 1; column <= OFFICIAL_LAST; column += 1) {
    sheet.getCell(top, column).font = { ...(sheet.getCell(top, column).font ?? {}), name: "Arial", size: 10 }
    sheet.getCell(bottom, column).font = { name: "Arial", size: 10 }
    sheet.getCell(top, column).border = thinBorder()
    sheet.getCell(bottom, column).border = thinBorder()
  }
}

function thinBorder(): Partial<ExcelJS.Borders> {
  const edge: ExcelJS.Border = { style: "thin", color: { argb: "FFD0C4DE" } }
  return { top: edge, left: edge, bottom: edge, right: edge }
}

function mergeGroups(sheet: ExcelJS.Worksheet, cells: CellMonthSummary[], topRows: number[]) {
  mergeRun(sheet, cells, topRows, 1, (cell) => cell.pastorName)
  mergeRun(sheet, cells, topRows, 2, (cell) => `${cell.pastorName}\u0000${cell.discipuladoraName}`)
}

function mergeRun(
  sheet: ExcelJS.Worksheet,
  cells: CellMonthSummary[],
  topRows: number[],
  column: number,
  keyOf: (cell: CellMonthSummary) => string,
) {
  let start = 0
  for (let index = 1; index <= cells.length; index += 1) {
    const same = index < cells.length && keyOf(cells[index]) === keyOf(cells[start])
    if (same) continue
    const first = topRows[start]
    const last = topRows[index - 1] + 1
    sheet.mergeCells(first, column, last, column)
    const label = column === 1 ? cells[start].pastorName : cells[start].discipuladoraName
    const cell = sheet.getCell(first, column)
    cell.value = label
    cell.alignment = { textRotation: 90, vertical: "middle", horizontal: "center", wrapText: true }
    cell.font = { name: "Arial", bold: true, size: 10 }
    start = index
  }
}

function addSizeFormatting(sheet: ExcelJS.Worksheet, topRows: number[]) {
  if (topRows.length === 0) return
  const refRange = `${ref(COL.members, topRows[0])}:${ref(COL.members, topRows[topRows.length - 1])}`
  const paint = (argb: string) => fill(argb)
  sheet.addConditionalFormatting({
    ref: refRange,
    rules: [
      {
        type: "expression",
        priority: 1,
        formulae: [`AND(ISNUMBER(${ref(COL.members, topRows[0])}),${ref(COL.members, topRows[0])}<=6)`],
        style: { fill: paint("FFFFCCCC") },
      },
      {
        type: "expression",
        priority: 2,
        formulae: [
          `AND(ISNUMBER(${ref(COL.members, topRows[0])}),${ref(COL.members, topRows[0])}>=7,${ref(COL.members, topRows[0])}<=9)`,
        ],
        style: { fill: paint("FF8DB3E2") },
      },
      {
        type: "expression",
        priority: 3,
        formulae: [`AND(ISNUMBER(${ref(COL.members, topRows[0])}),${ref(COL.members, topRows[0])}>=10)`],
        style: { fill: paint("FF00B050") },
      },
    ],
  })
}

function addColorFormatting(sheet: ExcelJS.Worksheet, topRows: number[]) {
  if (topRows.length === 0) return
  const refRange = `${ref(COL.color, topRows[0])}:${ref(COL.color, topRows[topRows.length - 1])}`
  sheet.addConditionalFormatting({
    ref: refRange,
    rules: (Object.keys(COLOR_FILLS) as Array<keyof typeof COLOR_FILLS>).map((slug, index) => ({
      type: "expression" as const,
      priority: index + 1,
      formulae: [
        `${ref(COL.color, topRows[0])}="${slug === "bege" ? "BEGE" : slug === "azul" ? "AZUL" : slug === "vermelha" ? "VERMELHA" : "VERDE"}"`,
      ],
      style: {
        fill: fill(COLOR_FILLS[slug]),
        font: {
          color: { argb: slug === "verde" ? "FF000000" : "FFFFFFFF" },
        },
      },
    })),
  })
}

function writeFooter(
  sheet: ExcelJS.Worksheet,
  topRows: number[],
  bottomRows: number[],
  cells: CellMonthSummary[],
) {
  const row = topRows[topRows.length - 1] + 3
  sheet.getCell(row, 3).value = "Totais"
  sheet.getCell(row, 3).font = { name: "Arial", bold: true }
  sheet.getCell(row, COL.members).value = { formula: `SUM(${listRefs(COL.members, topRows)})` }
  sheet.getCell(row + 1, 3).value = "Crianças / Juvenis"
  sheet.getCell(row + 1, COL.members).value = { formula: `SUM(${listRefs(COL.members, bottomRows)})` }
  sheet.getCell(row + 1, COL.youth).value = { formula: `SUM(${listRefs(COL.youth, bottomRows)})` }

  const ltRow = row + 2
  sheet.getCell(ltRow, 3).value = "Total de LT"
  sheet.getCell(ltRow, 5).value = {
    formula: `COUNTA(${listRefs(5, bottomRows)})`,
  }
  sheet.getCell(ltRow, 6).value = `Ideal = ${cells.length}`

  WEEK_MEMBER_COLUMNS.forEach((column) => {
    sheet.getCell(row, column).value = { formula: `SUM(${listRefs(column, topRows)})` }
  })
  WEEK_VISITOR_COLUMNS.forEach((column) => {
    sheet.getCell(row, column).value = { formula: `SUM(${listRefs(column, topRows)})` }
  })
  const footerM = sheet.getCell(row, COL.averageM)
  footerM.value = { formula: `ROUND(IFERROR(AVERAGE(${listRefs(COL.averageM, topRows)}),0),0)` }
  footerM.fill = fill(GRAY)
  const footerV = sheet.getCell(row, COL.averageV)
  footerV.value = { formula: `ROUND(IFERROR(AVERAGE(${listRefs(COL.averageV, topRows)}),0),0)` }
  footerV.fill = fill(GRAY)
  sheet.getCell(row, COL.percent).value = {
    formula: `IF(${ref(COL.members, row)}=0,"",${ref(COL.averageM, row)}/${ref(COL.members, row)})`,
  }
  sheet.getCell(row, COL.percent).numFmt = "0%"
  sheet.getCell(row, COL.percent).fill = fill(GRAY)

  const typeRow = row + 4
  sheet.getCell(typeRow, 3).value = "Por tipo"
  ;(["Crianças", "Juvenis", "C Mista J"] as const).forEach((label, index) => {
    const count = cells.filter((cell) => cell.cellType === label).length
    sheet.getCell(typeRow, 4 + index).value = `${label}: ${count}`
    const paint = typeKey(label)
    if (paint) sheet.getCell(typeRow, 4 + index).fill = fill(TYPE_FILLS[paint])
  })

  const parallelRow = typeRow + 1
  const parallelYes = cells.filter((cell) => cell.parallel === true).length
  const parallelNo = cells.filter((cell) => cell.parallel === false).length
  sheet.getCell(parallelRow, 3).value = `Paralelas Sim: ${parallelYes}  Não: ${parallelNo}`

  const colorRow = parallelRow + 1
  sheet.getCell(colorRow, 3).value = "Por cor"
  ;(["BEGE", "AZUL", "VERMELHA", "VERDE"] as const).forEach((label, index) => {
    const count = cells.filter((cell) => colorLabel(cell.color) === label).length
    const target = sheet.getCell(colorRow, 4 + index)
    target.value = `${label}: ${count}`
    const slug = label === "BEGE" ? "bege" : label === "AZUL" ? "azul" : label === "VERMELHA" ? "vermelha" : "verde"
    target.fill = fill(COLOR_FILLS[slug])
    target.font = {
      name: "Arial",
      color: { argb: slug === "verde" ? "FF000000" : "FFFFFFFF" },
    }
  })

  void bottomRows
}
