import { describe, expect, it } from "vitest"
import { messageForSetupFailure } from "./setup-account"

describe("erro da primeira conta", () => {
  it("reconhece a rede que já foi criada", () => {
    expect(messageForSetupFailure("duplicate key value violates profiles_one_admin_root")).toBe(
      "A rede já foi configurada. Entre com o e-mail da discipuladora.",
    )
  })

  it("traduz as mensagens conhecidas do banco", () => {
    expect(messageForSetupFailure("líder precisa de um discipulador")).toBe(
      "Não foi possível criar a primeira conta: líder precisa de um discipulador.",
    )
    expect(messageForSetupFailure("papel da conta ausente no cadastro")).toBe(
      "Não foi possível criar a primeira conta: papel da conta ausente no cadastro.",
    )
  })

  it("mostra o detalhe desconhecido e tira chave e JWT", () => {
    const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.assinatura"
    const shown = messageForSetupFailure(
      `Database error creating new user ${jwt} sb_secret_supersegredo bearer abc.def`,
    )
    expect(shown).toMatch(/^Não foi possível criar a primeira conta: /)
    expect(shown).not.toContain(jwt)
    expect(shown).not.toContain("sb_secret_supersegredo")
    expect(shown).toContain("[redigido]")
    expect(shown).not.toBe("Não foi possível criar a primeira conta. Tente de novo em instantes.")
  })
})
