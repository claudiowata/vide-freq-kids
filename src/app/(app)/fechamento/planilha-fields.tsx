"use client"

import { useActionState } from "react"
import { savePlanilhaFields, type FormState } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const initial: FormState = { error: null }

export function PlanilhaFieldsForm({
  cellId,
  year,
  month,
  mixed,
  memberCount,
  lost,
  childrenMembers,
  youthMembers,
  locked,
}: {
  cellId: string
  year: number
  month: number
  mixed: boolean
  memberCount: number
  lost: number | null
  childrenMembers: number | null
  youthMembers: number | null
  locked: boolean
}) {
  const [state, action, pending] = useActionState(savePlanilhaFields, initial)

  return (
    <form action={action} className="mt-2 space-y-2">
      <input type="hidden" name="cellId" value={cellId} />
      <input type="hidden" name="ano" value={year} />
      <input type="hidden" name="mes" value={month} />
      {mixed ? <input type="hidden" name="mista" value="sim" /> : null}
      <Label htmlFor={`perdidos-${cellId}`} className="text-xs">
        Perdidos
      </Label>
      <Input
        id={`perdidos-${cellId}`}
        name="perdidos"
        type="number"
        min={0}
        defaultValue={lost ?? ""}
        disabled={locked || pending}
      />
      {mixed ? (
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor={`criancas-${cellId}`} className="text-xs">
              Crianças
            </Label>
            <Input
              id={`criancas-${cellId}`}
              name="criancas"
              type="number"
              min={0}
              defaultValue={childrenMembers ?? ""}
              disabled={locked || pending}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`juvenis-${cellId}`} className="text-xs">
              Juvenis
            </Label>
            <Input
              id={`juvenis-${cellId}`}
              name="juvenis"
              type="number"
              min={0}
              defaultValue={youthMembers ?? ""}
              disabled={locked || pending}
            />
          </div>
        </div>
      ) : null}
      {mixed ? (
        <p className="text-xs text-ink/60">Os dois números somam Qtd.Mem ({memberCount}).</p>
      ) : null}
      {state.error ? (
        <p className="text-sm text-rose-800" role="alert">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="sm" variant="outline" disabled={locked || pending}>
        {pending ? "Salvando…" : "Salvar campos"}
      </Button>
    </form>
  )
}
