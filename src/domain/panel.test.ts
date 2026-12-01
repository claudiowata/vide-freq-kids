import { describe, expect, it } from "vitest"
import type { CellMonthSummary } from "./closing-sheet"
import { panelTotals, rankCells } from "./panel"

function cell(name: string, percent: number | null): CellMonthSummary {
  return {
    cellId: name,
    name,
    cellType: "Kids",
    leaderName: "Líder",
    memberCount: 2,
    visitorCount: 1,
    weeks: [null, null, null, null, null],
    indicators: { membersAverage: 1, attendancePercent: percent, visitorsAverage: 0 },
    mothers: 0,
    fathers: 0,
    closed: false,
    parallel: null,
    color: null,
  }
}

describe("painel", () => {
  it("soma a subárvore e ordena pela presença, com vazio no fim", () => {
    const cells = [cell("Beta", 40), cell("Alfa", null), cell("Gama", 80)]
    expect(panelTotals(cells)).toEqual({ members: 6, visitors: 3, attendance: 60 })
    expect(rankCells(cells).map((item) => item.name)).toEqual(["Gama", "Beta", "Alfa"])
  })
})
