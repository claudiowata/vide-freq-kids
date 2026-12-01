import { describe, expect, it } from "vitest"
import { countPresentByWeek, hasPresence, weekOfMonth } from "./presence-weeks"

describe("presença por semana", () => {
  it("agrupa o dia do mês em até cinco semanas", () => {
    expect(weekOfMonth("2026-11-01")).toBe(1)
    expect(weekOfMonth("2026-11-07")).toBe(1)
    expect(weekOfMonth("2026-11-08")).toBe(2)
    expect(weekOfMonth("2026-11-31")).toBe(5)
  })

  it("conta só presença e deixa a semana vazia em zero", () => {
    const weeks = countPresentByWeek([
      { heldOn: "2026-11-03", present: true },
      { heldOn: "2026-11-03", present: false },
      { heldOn: "2026-11-18", present: true },
    ])
    expect(weeks.map((week) => week.present)).toEqual([1, 0, 1, 0, 0])
    expect(hasPresence(weeks)).toBe(true)
    expect(hasPresence(countPresentByWeek([{ heldOn: "2026-11-03", present: false }]))).toBe(false)
  })
})
