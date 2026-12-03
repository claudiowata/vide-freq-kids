import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { PasswordField, passwordToggleLabel } from "./password-field"

describe("mostrar senha", () => {
  it("nomeia o botão e começa oculta", () => {
    expect(passwordToggleLabel(false)).toBe("Mostrar senha")
    expect(passwordToggleLabel(true)).toBe("Ocultar senha")
    const html = renderToStaticMarkup(
      createElement(PasswordField, {
        id: "password",
        name: "password",
        label: "Senha",
        autoComplete: "current-password",
      }),
    )
    expect(html).toContain('type="password"')
    expect(html).toContain('aria-label="Mostrar senha"')
    expect(html).toContain('aria-pressed="false"')
    expect(html).toContain('type="button"')
  })
})
