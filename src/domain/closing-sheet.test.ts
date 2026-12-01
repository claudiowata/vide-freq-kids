import { describe, expect, it } from "vitest"
import { SHEET_HEADERS, monthEndIso, summarizeCell, summaryRow } from "./closing-sheet"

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
    expect(SHEET_HEADERS).toContain("Cor")
    expect(summaryRow(summary, {
      sentToEncontro: null,
      youthBaptized: null,
      projectCell: null,
      bridgeVisitors: null,
      notes: null,
    })[24]).toBeNull()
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
