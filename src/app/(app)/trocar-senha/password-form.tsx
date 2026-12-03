"use client"

import { useActionState } from "react"
import { changePassword, type FormState } from "./actions"
import { PasswordField } from "@/components/password-field"
import { Button } from "@/components/ui/button"

const initial: FormState = { error: null }

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, initial)

  return (
    <form action={action} className="mt-6 space-y-4">
      <PasswordField
        id="password"
        name="password"
        label="Nova senha"
        autoComplete="new-password"
        minLength={8}
        required
      />
      <PasswordField
        id="confirm"
        name="confirm"
        label="Confirmar"
        autoComplete="new-password"
        minLength={8}
        required
      />
      {state.error ? (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Salvando…" : "Salvar senha"}
      </Button>
    </form>
  )
}
