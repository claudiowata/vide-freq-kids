"use client"

import { useActionState } from "react"
import { setObreira, type FormState } from "./actions"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"

const initial: FormState = { error: null }

export function ObreiraForm({
  discipuladoraId,
  discipuladoraName,
  obreiraId,
  people,
}: {
  discipuladoraId: string
  discipuladoraName: string
  obreiraId: string | null
  people: { id: string; fullName: string }[]
}) {
  const [state, action, pending] = useActionState(setObreira, initial)

  return (
    <form action={action} className="space-y-2 rounded-2xl bg-[#FFF8EE] px-3 py-3 ring-1 ring-primary/10">
      <input type="hidden" name="discipuladora" value={discipuladoraId} />
      <Label htmlFor={`obreira-${discipuladoraId}`}>
        Obreira de {discipuladoraName}
      </Label>
      <p className="text-xs leading-5 text-ink/65">
        Opcional. Fica entre a pastora e esta discipuladora. Sem obreira, a coluna não entra na planilha.
      </p>
      <select
        id={`obreira-${discipuladoraId}`}
        name="obreira"
        defaultValue={obreiraId ?? ""}
        className="flex h-11 w-full rounded-xl border border-input bg-white px-3 text-sm text-ink"
      >
        <option value="">Sem obreira</option>
        {people.map((person) => (
          <option key={person.id} value={person.id}>
            {person.fullName}
          </option>
        ))}
      </select>
      {state.error ? (
        <p className="text-sm text-rose-800" role="alert">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? "Salvando…" : "Salvar obreira"}
      </Button>
    </form>
  )
}
