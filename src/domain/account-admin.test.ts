import { describe, expect, it } from "vitest"
import { validateManagedAccount } from "./account-admin"

describe("contas criadas pelo administrador", () => {
  it("aceita pastora, discipuladora e líder solto", () => {
    expect(validateManagedAccount({ role: "pastor", supervisorId: null, supervisorRole: null })).toBeNull()
    expect(
      validateManagedAccount({ role: "discipulador", supervisorId: null, supervisorRole: null }),
    ).toBeNull()
    expect(validateManagedAccount({ role: "lider", supervisorId: null, supervisorRole: null })).toBeNull()
  })

  it("recusa o administrador como superior", () => {
    expect(
      validateManagedAccount({
        role: "lider",
        supervisorId: "admin",
        supervisorRole: "admin",
      }),
    ).toMatch(/hierarquia/)
  })

  it("o líder vinculado responde a uma discipuladora", () => {
    expect(
      validateManagedAccount({
        role: "lider",
        supervisorId: "ana",
        supervisorRole: "discipulador",
      }),
    ).toBeNull()
    expect(
      validateManagedAccount({
        role: "lider",
        supervisorId: "olga",
        supervisorRole: "pastor",
      }),
    ).toMatch(/discipuladora/)
  })
})