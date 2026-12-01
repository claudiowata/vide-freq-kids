import { describe, expect, it } from "vitest"
import {
  callChoices,
  callIsLocked,
  choiceFromAttendance,
  validateVisitorName,
} from "./call"

describe("chamada", () => {
  it("esconde a semana do outro responsável sem guarda e no culto", () => {
    expect(callChoices("celula", false)).toEqual(["presente", "falta"])
    expect(callChoices("celula", true)).toEqual(["presente", "falta", "outro_responsavel"])
    expect(callChoices("culto", true)).toEqual(["presente", "falta"])
  })

  it("trava a data que já caiu num mês avaliado", () => {
    expect(callIsLocked("2026-10-15", "2026-10-31")).toBe(true)
    expect(callIsLocked("2026-10-31", "2026-10-31")).toBe(true)
    expect(callIsLocked("2026-11-01", "2026-10-31")).toBe(false)
    expect(callIsLocked("2026-11-01", null)).toBe(false)
  })

  it("lê a marca gravada e recusa visitante sem nome", () => {
    expect(choiceFromAttendance({ present: true, outroResponsavel: false })).toBe("presente")
    expect(choiceFromAttendance({ present: false, outroResponsavel: false })).toBe("falta")
    expect(choiceFromAttendance({ present: false, outroResponsavel: true })).toBe("outro_responsavel")
    expect(validateVisitorName("  ")).toMatch(/nome/)
    expect(validateVisitorName("Ana")).toBeNull()
  })
})
