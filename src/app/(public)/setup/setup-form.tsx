"use client"

import { useActionState } from "react"
import { bootstrapRoot, type FormState } from "./actions"
import { PasswordField } from "@/components/password-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const initial: FormState = { error: null }

export function SetupForm() {
  const [state, action, pending] = useActionState(bootstrapRoot, initial)

  return (
    <form action={action} className="mt-6 space-y-4">
      <div className="space-y-2">
        <Label htmlFor="fullName">Nome</Label>
        <Input id="fullName" name="fullName" autoComplete="name" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="username" required />
      </div>
      <PasswordField
        id="password"
        name="password"
        label="Senha"
        autoComplete="new-password"
        minLength={8}
        required
      />
      <PasswordField
        id="confirm"
        name="confirm"
        label="Confirmar senha"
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
        {pending ? "Criando…" : "Começar a rede"}
      </Button>
    </form>
  )
}
