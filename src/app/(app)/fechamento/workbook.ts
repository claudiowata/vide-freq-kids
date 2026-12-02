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
  const showOb = input.cells.some((cell) => Boolean(cell.obreiraName))
  const shift = showOb ? 1 : 0
  const headers = showOb ? [SHEET_HEADERS[0], "Ob.", ...SHEET_HEADERS.slice(1)] : [...SHEET_HEADERS]
  const workbook = new ExcelJS.Workbook()
  workbook.creator = "Vide Freq Kids"
  const sheet = workbook.addWorksheet(sheetTabName(input.year, input.month), {
    views: [{ state: "frozen", xSplit: 3 + shift, ySplit: 5 }],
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

  sheet.mergeCells(1, 1, 1, 15 + shift)
  sheet.getCell(1, 1).value = sheetTitle(input.year, input.month)
  sheet.getCell(1, 1).font = { name: "Arial", bold: true, size: 16, color: { argb: "FF3E145C" } }
  sheet.getCell(1, 16 + shift).value = `REDE: ${input.network || "Radicais Kids"}`
  sheet.getCell(1, 16 + shift).font = { name: "Arial", bold: true, size: 12 }

  sheet.mergeCells(2, 1, 2, OFFICIAL_LAST + shift)
  sheet.getCell(2, 1).value = "FAVOR NUNCA PREENCHER NA COR CINZA"
  sheet.getCell(2, 1).font = { name: "Arial", bold: true, color: { argb: "FF000000" } }
  sheet.getCell(2, 1).fill = fill(GRAY)

  sheet.mergeCells(3, 1, 3, OFFICIAL_LAST + shift)
  sheet.getCell(3, 1).value =
    "Cor da célula (não é a faixa de tamanho): BEGE recém-aberta (1 mês ou embrião); AZUL normal/saudável (líder, LT, lugar comporta); VERMELHA com problemas (fechou, líder saiu ou mudou, sem LT, anfitrião saiu, pronta para multiplicar sem auxiliar); VERDE pronta para multiplicar (líder e LT, casa para a nova, anfitrião)."
  sheet.getCell(3, 1).font = { name: "Arial", size: 9 }
  sheet.getCell(3, 1).alignment = { wrapText: true, vertical: "middle" }
  sheet.getRow(3).height = 32

  sheet.mergeCells(4, 1, 4, OFFICIAL_LAST + shift)
  sheet.getCell(4, 1).value =
    "Qtd.Mem: até 6 rosa, 7 a 9 azul, 10 ou mais verde. Tipo: Crianças amarelo, Juvenis verde, C Mista J laranja. Essas cores não são a classificação da célula."
  sheet.getCell(4, 1).font = { name: "Arial", size: 9 }

  headers.forEach((header, index) => {
    const cell = sheet.getCell(5, index + 1)
    cell.value = header
    cell.font = { name: "Arial", bold: true, color: { argb: "FFFFFFFF" }, size: 9 }
    cell.fill = fill(HEADER_FILL)
    cell.alignment = { wrapText: true, vertical: "middle", horizontal: "center" }
  })
  sheet.getRow(5).height = 30
  sheet.getColumn(COL.notes + shift).width = 28
  const notesHeader = sheet.getCell(5, COL.notes + shift)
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
    writePair(sheet, top, bottom, cell, extra ?? null, shift)
  })

  if (ordered.length > 0) {
    mergeGroups(sheet, ordered, topRows, shift)
    addSizeFormatting(sheet, topRows, shift)
    addColorFormatting(sheet, topRows, shift)
    writeFooter(sheet, topRows, bottomRows, ordered, shift)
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

function at(column: number, shift: number): number {
  return column >= 2 ? column + shift : column
}

function writePair(
  sheet: ExcelJS.Worksheet,
  top: number,
  bottom: number,
  cell: CellMonthSummary,
  extra: SheetExtras | null,
  shift: number,
) {
  const gray = (row: number, column: number) => {
    const target = sheet.getCell(row, column)
    target.fill = fill(GRAY)
    target.font = { name: "Arial", color: { argb: "FF595959" } }
  }

  if (shift) sheet.getCell(top, 2).value = cell.obreiraName
  sheet.getCell(top, at(3, shift)).value = cell.leaderName
  sheet.getCell(bottom, at(3, shift)).value = cell.hostName
  sheet.getCell(top, at(4, shift)).value = cell.cellType
  const typePaint = typeFill(cell.cellType)
  if (typePaint) sheet.getCell(top, at(4, shift)).fill = fill(typePaint)
  sheet.getCell(bottom, at(4, shift)).value = cell.schedule
  sheet.getCell(top, at(5, shift)).value = brazilianDate(cell.startedOn)
  sheet.getCell(bottom, at(5, shift)).value = cell.traineeName
  sheet.getCell(top, at(6, shift)).value = brazilianDate(cell.multipliedOn)
  sheet.getCell(top, at(COL.members, shift)).value = cell.memberCount
  sheet.getCell(bottom, at(COL.members, shift)).value = cell.childrenMembers
  sheet.getCell(bottom, at(COL.youth, shift)).value = cell.youthMembers
  sheet.getCell(top, at(9, shift)).value = extra?.sentToEncontro ?? null
  sheet.getCell(top, at(10, shift)).value = extra?.youthBaptized ?? null
  sheet.getCell(top, at(11, shift)).value = yesNo(extra?.projectCell ?? null)
  sheet.getCell(top, at(12, shift)).value = extra?.bridgeVisitors ?? null
  sheet.getCell(top, at(13, shift)).value = cell.mothers
  sheet.getCell(top, at(14, shift)).value = cell.fathers
  sheet.getCell(top, at(COL.color, shift)).value = colorLabel(cell.color)
  sheet.getCell(top, at(16, shift)).value = yesNo(cell.parallel)
  sheet.getCell(top, at(17, shift)).value = cell.lost

  cell.weeks.forEach((week, weekIndex) => {
    sheet.getCell(top, at(WEEK_MEMBER_COLUMNS[weekIndex], shift)).value = week?.members ?? null
    sheet.getCell(top, at(WEEK_VISITOR_COLUMNS[weekIndex], shift)).value = week?.visitors ?? null
  })

  const averageM = sheet.getCell(top, at(COL.averageM, shift))
  averageM.value = { formula: averageFormula(WEEK_MEMBER_COLUMNS.map((column) => at(column, shift)), top) }
  gray(top, at(COL.averageM, shift))
  const percent = sheet.getCell(top, at(COL.percent, shift))
  percent.value = {
    formula: `IF(${ref(at(COL.members, shift), top)}=0,"",${ref(at(COL.averageM, shift), top)}/${ref(at(COL.members, shift), top)})`,
  }
  percent.numFmt = "0%"
  gray(top, at(COL.percent, shift))
  const averageV = sheet.getCell(top, at(COL.averageV, shift))
  averageV.value = { formula: averageFormula(WEEK_VISITOR_COLUMNS.map((column) => at(column, shift)), top) }
  gray(top, at(COL.averageV, shift))

  if (extra?.notes) sheet.getCell(top, at(COL.notes, shift)).value = extra.notes

  for (let column = 1; column <= OFFICIAL_LAST + shift; column += 1) {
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

function mergeGroups(
  sheet: ExcelJS.Worksheet,
  cells: CellMonthSummary[],
  topRows: number[],
  shift: number,
) {
  mergeRun(sheet, cells, topRows, 1, (cell) => cell.pastorName, (cell) => cell.pastorName)
  if (shift) {
    mergeRun(
      sheet,
      cells,
      topRows,
      2,
      (cell) => `${cell.pastorName}\u0000${cell.obreiraName ?? ""}`,
      (cell) => cell.obreiraName ?? "",
    )
  }
  mergeRun(
    sheet,
    cells,
    topRows,
    2 + shift,
    (cell) => `${cell.pastorName}\u0000${cell.discipuladoraName}`,
    (cell) => cell.discipuladoraName,
  )
}

function mergeRun(
  sheet: ExcelJS.Worksheet,
  cells: CellMonthSummary[],
  topRows: number[],
  column: number,
  keyOf: (cell: CellMonthSummary) => string,
  labelOf: (cell: CellMonthSummary) => string,
) {
  let start = 0
  for (let index = 1; index <= cells.length; index += 1) {
    const same = index < cells.length && keyOf(cells[index]) === keyOf(cells[start])
    if (same) continue
    const first = topRows[start]
    const last = topRows[index - 1] + 1
    sheet.mergeCells(first, column, last, column)
    const label = labelOf(cells[start])
    const cell = sheet.getCell(first, column)
    cell.value = label
    cell.alignment = { textRotation: 90, vertical: "middle", horizontal: "center", wrapText: true }
    cell.font = { name: "Arial", bold: true, size: 10 }
    start = index
  }
}

function addSizeFormatting(sheet: ExcelJS.Worksheet, topRows: number[], shift: number) {
  if (topRows.length === 0) return
  const member = at(COL.members, shift)
  const refRange = `${ref(member, topRows[0])}:${ref(member, topRows[topRows.length - 1])}`
  const paint = (argb: string) => fill(argb)
  sheet.addConditionalFormatting({
    ref: refRange,
    rules: [
      {
        type: "expression",
        priority: 1,
        formulae: [`AND(ISNUMBER(${ref(member, topRows[0])}),${ref(member, topRows[0])}<=6)`],
        style: { fill: paint("FFFFCCCC") },
      },
      {
        type: "expression",
        priority: 2,
        formulae: [
          `AND(ISNUMBER(${ref(member, topRows[0])}),${ref(member, topRows[0])}>=7,${ref(member, topRows[0])}<=9)`,
        ],
        style: { fill: paint("FF8DB3E2") },
      },
      {
        type: "expression",
        priority: 3,
        formulae: [`AND(ISNUMBER(${ref(member, topRows[0])}),${ref(member, topRows[0])}>=10)`],
        style: { fill: paint("FF00B050") },
      },
    ],
  })
}

function addColorFormatting(sheet: ExcelJS.Worksheet, topRows: number[], shift: number) {
  if (topRows.length === 0) return
  const color = at(COL.color, shift)
  const refRange = `${ref(color, topRows[0])}:${ref(color, topRows[topRows.length - 1])}`
  sheet.addConditionalFormatting({
    ref: refRange,
    rules: (Object.keys(COLOR_FILLS) as Array<keyof typeof COLOR_FILLS>).map((slug, index) => ({
      type: "expression" as const,
      priority: index + 1,
      formulae: [
        `${ref(color, topRows[0])}="${slug === "bege" ? "BEGE" : slug === "azul" ? "AZUL" : slug === "vermelha" ? "VERMELHA" : "VERDE"}"`,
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
  shift: number,
) {
  const row = topRows[topRows.length - 1] + 3
  const members = at(COL.members, shift)
  const youth = at(COL.youth, shift)
  sheet.getCell(row, at(3, shift)).value = "Totais"
  sheet.getCell(row, at(3, shift)).font = { name: "Arial", bold: true }
  sheet.getCell(row, members).value = { formula: `SUM(${listRefs(members, topRows)})` }
  sheet.getCell(row + 1, at(3, shift)).value = "Crianças / Juvenis"
  sheet.getCell(row + 1, members).value = { formula: `SUM(${listRefs(members, bottomRows)})` }
  sheet.getCell(row + 1, youth).value = { formula: `SUM(${listRefs(youth, bottomRows)})` }

  const ltRow = row + 2
  sheet.getCell(ltRow, at(3, shift)).value = "Total de LT"
  sheet.getCell(ltRow, at(5, shift)).value = {
    formula: `COUNTA(${listRefs(at(5, shift), bottomRows)})`,
  }
  sheet.getCell(ltRow, at(6, shift)).value = `Ideal = ${cells.length}`

  WEEK_MEMBER_COLUMNS.forEach((column) => {
    const shifted = at(column, shift)
    sheet.getCell(row, shifted).value = { formula: `SUM(${listRefs(shifted, topRows)})` }
  })
  WEEK_VISITOR_COLUMNS.forEach((column) => {
    const shifted = at(column, shift)
    sheet.getCell(row, shifted).value = { formula: `SUM(${listRefs(shifted, topRows)})` }
  })
  const averageM = at(COL.averageM, shift)
  const averageV = at(COL.averageV, shift)
  const percent = at(COL.percent, shift)
  const footerM = sheet.getCell(row, averageM)
  footerM.value = { formula: `ROUND(IFERROR(AVERAGE(${listRefs(averageM, topRows)}),0),0)` }
  footerM.fill = fill(GRAY)
  const footerV = sheet.getCell(row, averageV)
  footerV.value = { formula: `ROUND(IFERROR(AVERAGE(${listRefs(averageV, topRows)}),0),0)` }
  footerV.fill = fill(GRAY)
  sheet.getCell(row, percent).value = {
    formula: `IF(${ref(members, row)}=0,"",${ref(averageM, row)}/${ref(members, row)})`,
  }
  sheet.getCell(row, percent).numFmt = "0%"
  sheet.getCell(row, percent).fill = fill(GRAY)

  const typeRow = row + 4
  sheet.getCell(typeRow, at(3, shift)).value = "Por tipo"
  ;(["Crianças", "Juvenis", "C Mista J"] as const).forEach((label, index) => {
    const count = cells.filter((cell) => cell.cellType === label).length
    sheet.getCell(typeRow, at(4, shift) + index).value = `${label}: ${count}`
    const paint = typeKey(label)
    if (paint) sheet.getCell(typeRow, at(4, shift) + index).fill = fill(TYPE_FILLS[paint])
  })

  const parallelRow = typeRow + 1
  const parallelYes = cells.filter((cell) => cell.parallel === true).length
  const parallelNo = cells.filter((cell) => cell.parallel === false).length
  sheet.getCell(parallelRow, at(3, shift)).value = `Paralelas Sim: ${parallelYes}  Não: ${parallelNo}`

  const colorRow = parallelRow + 1
  sheet.getCell(colorRow, at(3, shift)).value = "Por cor"
  ;(["BEGE", "AZUL", "VERMELHA", "VERDE"] as const).forEach((label, index) => {
    const count = cells.filter((cell) => colorLabel(cell.color) === label).length
    const target = sheet.getCell(colorRow, at(4, shift) + index)
    target.value = `${label}: ${count}`
    const slug = label === "BEGE" ? "bege" : label === "AZUL" ? "azul" : label === "VERMELHA" ? "vermelha" : "verde"
    target.fill = fill(COLOR_FILLS[slug])
    target.font = {
      name: "Arial",
      color: { argb: slug === "verde" ? "FF000000" : "FFFFFFFF" },
    }
  })
}
