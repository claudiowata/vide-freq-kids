import { describe, expect, it } from "vitest"
import { cellColorLabel, isCellColor } from "./cell-color"

describe("cor da célula", () => {
  it("mostra a cor gravada e não calcula faixa", () => {
    expect(isCellColor("azul")).toBe(true)
    expect(isCellColor("roxa")).toBe(false)
    expect(cellColorLabel("verde")).toBe("VERDE")
    expect(cellColorLabel(null)).toBeNull()
    expect(cellColorLabel("calculada")).toBeNull()
  })
})
