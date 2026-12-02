import { expect, test } from "@playwright/test"

test("login renderiza no celular", async ({ page }) => {
  await page.goto("/login")
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible()
  expect(page.viewportSize()?.width ?? 0).toBeLessThan(500)
})

test("setup renderiza sem backend", async ({ page }) => {
  await page.goto("/setup")
  await expect(
    page.getByText("Defina as variáveis do Supabase em .env.local antes do primeiro acesso."),
  ).toBeVisible()
})

test("cadastro sem sessão volta ao login", async ({ page }) => {
  await page.goto("/cadastro")
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible()
})

test("acompanhar sem sessão volta ao login", async ({ page }) => {
  await page.goto("/acompanhar")
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible()
})

test("fechamento sem sessão volta ao login", async ({ page }) => {
  await page.goto("/fechamento")
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible()
})

test("frequência sem sessão volta ao login", async ({ page }) => {
  await page.goto("/frequencia")
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible()
})

test("reset de senha renderiza sem sessão de recuperação", async ({ page }) => {
  await page.goto("/redefinir-senha")
  await expect(page).toHaveURL(/\/esqueci-senha/)
  await expect(page.getByRole("heading", { name: "Esqueci minha senha" })).toBeVisible()
  await expect(
    page.getByText("Este link expirou ou a sessão de recuperação não é mais válida."),
  ).toBeVisible()
})
