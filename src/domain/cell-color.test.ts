import { describe, expect, it } from "vitest"
import { cellColorFromIndicators } from "./cell-color"

describe("cor da célula", () => {
  it("não inventa faixa enquanto a regra não existe", () => {
    expect(
      cellColorFromIndicators({
        attendancePercent: 90,
        membersAverage: 12,
        visitorsAverage: 3,
      }),
    ).toBeNull()
    expect(
      cellColorFromIndicators({
        attendancePercent: null,
        membersAverage: null,
        visitorsAverage: null,
      }),
    ).toBeNull()
  })
})
