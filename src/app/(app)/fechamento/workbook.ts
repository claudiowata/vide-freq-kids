import ExcelJS from "exceljs"
import { SHEET_HEADERS, summaryRow, type CellMonthSummary } from "@/domain/closing-sheet"

export async function workbookBuffer(
  monthLabel: string,
  cells: CellMonthSummary[],
  extras: Map<string, Parameters<typeof summaryRow>[1]>,
): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = "Vide Freq Kids"
  const sheet = workbook.addWorksheet("Acompanhamento")
  sheet.addRow([`Fechamento ${monthLabel}`])
  sheet.addRow([
    "A cor da célula não é calculada: a regra verde, azul, vermelha ou bege ainda não foi definida.",
  ])
  sheet.addRow([...SHEET_HEADERS])
  const header = sheet.getRow(3)
  header.font = { bold: true, color: { argb: "FF3E145C" } }
  for (const cell of cells) {
    const extra = extras.get(cell.cellId) ?? {
      sentToEncontro: null,
      youthBaptized: null,
      projectCell: null,
      bridgeVisitors: null,
      notes: null,
    }
    sheet.addRow(summaryRow(cell, extra))
  }
  sheet.columns.forEach((column) => {
    column.width = 18
  })
  const buffer = await workbook.xlsx.writeBuffer()
  return new Uint8Array(buffer)
}
