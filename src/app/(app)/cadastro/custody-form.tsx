"use client"

import { useActionState, useState } from "react"
import { saveSharedCustody, type FormState } from "./actions"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"

const initial: FormState = { error: null }

export function CustodyForm({
  childId,
  shared,
}: {
  childId: string
  shared: boolean
}) {
  const [state, action, pending] = useActionState(saveSharedCustody, initial)
  const [checked, setChecked] = useState(shared)

  return (
    <form action={action} className="mt-2 space-y-2">
      <input type="hidden" name="childId" value={childId} />
      {checked ? <input type="hidden" name="guarda" value="on" /> : null}
      <label className="flex min-h-11 items-start gap-3 text-sm leading-5 text-ink">
        <Checkbox
          checked={checked}
          onCheckedChange={(value) => setChecked(value === true)}
          className="mt-0.5 size-5"
        />
        <span>Guarda compartilhada (uma semana com cada responsável)</span>
      </label>
      {state.error ? (
        <p className="text-sm text-rose-800" role="alert">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? "Salvando…" : "Salvar guarda"}
      </Button>
    </form>
  )
}
