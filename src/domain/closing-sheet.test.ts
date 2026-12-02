import ExcelJS from "exceljs"
import { describe, expect, it } from "vitest"
import { workbookBuffer } from "@/app/(app)/fechamento/workbook"
import {
  faixaIsConsistent,
  memberSplit,
  monthEndIso,
  perdidosIsValid,
  scheduleLabel,
  sheetTabName,
  sheetTitle,
  spreadsheetTypeLabel,
  summarizeCell,
} from "./closing-sheet"

describe("planilha de fechamento", () => {
  it("fecha o mês no último dia e resume M, % e V", () => {
    expect(monthEndIso(2026, 11)).toBe("2026-11-30")
    const summary = summarizeCell({
      cellId: "celula",
      name: "Célula do Bruno",
      cellType: "Kids",
      leaderName: "Bruno",
      parallel: false,
      color: null,
      monthEnd: "2026-11-30",
      children: [
        {
          id: "lia",
          status: "membro",
          motherConverted: true,
          fatherConverted: false,
          evaluatedThrough: "2026-10-31",
        },
        {
          id: "duda",
          status: "visitante",
          motherConverted: false,
          fatherConverted: false,
          evaluatedThrough: "2026-10-31",
        },
      ],
      marks: [
        { childId: "lia", heldOn: "2026-11-03", choice: "presente" },
        { childId: "duda", heldOn: "2026-11-03", choice: "presente" },
        { childId: "lia", heldOn: "2026-11-03", choice: "outro_responsavel" },
      ],
      closedOn: null,
    })
    expect(summary.closed).toBe(false)
    expect(summary.indicators).toEqual({
      membersAverage: 1,
      attendancePercent: 100,
      visitorsAverage: 1,
    })
    expect(summary.weeks[0]).toEqual({ members: 1, visitors: 1 })
    expect(summary.weeks[1]).toBeNull()
    expect(summary.childrenMembers).toBeNull()
    expect(summary.youthMembers).toBeNull()
  })

  it("aceita a faixa da mista só quando a soma é Qtd.Mem", async () => {
    expect(faixaIsConsistent(null, null, 4)).toBe(true)
    expect(faixaIsConsistent(1, 3, 4)).toBe(true)
    expect(faixaIsConsistent(1, 3, 5)).toBe(false)
    expect(perdidosIsValid(null)).toBe(true)
    expect(perdidosIsValid(0)).toBe(true)
    expect(perdidosIsValid(-1)).toBe(false)
    const mixed = summarizeCell({
      cellId: "mista",
      name: "Célula Mista Exemplo",
      cellType: "C Mista J",
      cellTypeSlug: "mista_juvenis",
      leaderName: "Clara Lima",
      obreiraName: "Helena Obreira",
      lost: 2,
      reportedChildren: 1,
      reportedYouth: 3,
      parallel: false,
      color: "verde",
      monthEnd: "2026-06-30",
      children: [
        {
          id: "lia",
          status: "membro",
          motherConverted: false,
          fatherConverted: false,
          evaluatedThrough: null,
        },
        {
          id: "caio",
          status: "membro",
          motherConverted: false,
          fatherConverted: false,
          evaluatedThrough: null,
        },
        {
          id: "duda",
          status: "membro",
          motherConverted: false,
          fatherConverted: false,
          evaluatedThrough: null,
        },
        {
          id: "ivo",
          status: "membro",
          motherConverted: false,
          fatherConverted: false,
          evaluatedThrough: null,
        },
      ],
      marks: [],
      closedOn: null,
    })
    expect(mixed.childrenMembers).toBe(1)
    expect(mixed.youthMembers).toBe(3)
    expect(mixed.lost).toBe(2)
    expect(mixed.obreiraName).toBe("Helena Obreira")
    const bytes = await workbookBuffer({
      year: 2026,
      month: 6,
      network: "Radicais Kids",
      cells: [mixed],
      extras: new Map(),
    })
    const book = new ExcelJS.Workbook()
    await book.xlsx.load(bytes as unknown as Parameters<ExcelJS.Xlsx["load"]>[0])
    const sheet = book.getWorksheet("JUN2026")
    expect(sheet?.getCell("B5").value).toBe("Ob.")
    expect(sheet?.getCell("B6").value).toBe("Helena Obreira")
    expect(sheet?.getCell("H7").value).toBe(1)
    expect(sheet?.getCell("I7").value).toBe(3)
    expect(sheet?.getCell("R6").value).toBe(2)
    expect(sheet?.views[0]).toMatchObject({ xSplit: 4, ySplit: 5 })
  })

  it("usa o rótulo da planilha e só desdobra Qtd.Mem quando o tipo é único", () => {
    expect(spreadsheetTypeLabel("kids")).toBe("Crianças")
    expect(spreadsheetTypeLabel("juvenis")).toBe("Juvenis")
    expect(spreadsheetTypeLabel("mista_juvenis")).toBe("C Mista J")
    expect(memberSplit("kids", 4)).toEqual({ children: 4, youth: 0 })
    expect(memberSplit("juvenis", 4)).toEqual({ children: 0, youth: 4 })
    expect(memberSplit("mista_juvenis", 4)).toEqual({ children: null, youth: null })
    expect(sheetTabName(2026, 6)).toBe("JUN2026")
    expect(sheetTitle(2026, 6)).toBe("ACOMPANHAMENTO DE CÉLULAS JUNHO 2026")
    expect(scheduleLabel(3, "19:30:00")).toBe("Quarta 19:30")
  })

  it("grava fórmula cinza, aba e congelamento no layout oficial", async () => {
    const cell = summarizeCell({
      cellId: "celula-clara",
      name: "Célula da Clara",
      cellType: "Crianças",
      cellTypeSlug: "kids",
      leaderName: "Clara Lima",
      pastorName: "Sem pastora",
      discipuladoraName: "Ana Raiz",
      network: "Radicais Kids",
      hostName: "Helena Costa",
      traineeName: "Lia Treino",
      schedule: "Quarta 19:30",
      startedOn: "2026-02-01",
      multipliedOn: null,
      parallel: false,
      color: "azul",
      monthEnd: "2026-06-30",
      children: [
        {
          id: "lia",
          status: "membro",
          motherConverted: false,
          fatherConverted: false,
          evaluatedThrough: null,
        },
      ],
      marks: [{ childId: "lia", heldOn: "2026-06-03", choice: "presente" }],
      closedOn: null,
    })
    expect(cell.cellType).toBe("Crianças")
    expect(cell.childrenMembers).toBe(1)
    expect(cell.youthMembers).toBe(0)
    const bytes = await workbookBuffer({
      year: 2026,
      month: 6,
      network: "Radicais Kids",
      cells: [cell],
      extras: new Map(),
    })
    const book = new ExcelJS.Workbook()
    await book.xlsx.load(bytes as unknown as Parameters<ExcelJS.Xlsx["load"]>[0])
    const sheet = book.getWorksheet("JUN2026")
    expect(sheet?.name).toBe("JUN2026")
    expect(String(sheet?.getCell("A1").value)).toContain("ACOMPANHAMENTO DE CÉLULAS JUNHO 2026")
    expect(String(sheet?.getCell("P1").value)).toBe("REDE: Radicais Kids")
    expect(sheet?.getCell("B5").value).toBe("Discipuladora")
    expect(sheet?.getCell("Q6").value).toBeNull()
    expect(String(sheet?.getCell("A2").value)).toContain("FAVOR NUNCA PREENCHER")
    expect(sheet?.views[0]).toMatchObject({ state: "frozen", xSplit: 3, ySplit: 5 })
    expect(sheet?.pageSetup.orientation).toBe("landscape")
    const formula = sheet?.getCell("AB6").value
    expect(formula).toMatchObject({ formula: expect.stringContaining("AVERAGE") })
    expect(sheet?.getCell("AB6").fill).toMatchObject({ fgColor: { argb: "FFD9D9D9" } })
    expect(sheet?.getCell("AC6").numFmt).toBe("0%")
    expect(sheet?.getCell("C7").value).toBe("Helena Costa")
    expect(sheet?.getCell("H7").value).toBe(0)
    expect(sheet?.getCell("O6").value).toBe("AZUL")
  })

  it("trata o mês como fechado quando o status já foi avaliado até o fim", () => {
    const summary = summarizeCell({
      cellId: "celula",
      name: "Célula",
      cellType: "Juvenis",
      leaderName: "Clara",
      parallel: null,
      color: null,
      monthEnd: "2026-10-31",
      children: [
        {
          id: "lia",
          status: "membro",
          motherConverted: false,
          fatherConverted: false,
          evaluatedThrough: "2026-10-31",
        },
      ],
      marks: [],
      closedOn: null,
    })
    expect(summary.closed).toBe(true)
  })
})
