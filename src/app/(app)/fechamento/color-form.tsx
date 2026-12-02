"use client"

import { useActionState } from "react"
import { setMonthColor, type FormState } from "./actions"
import { CELL_COLOR_LEGEND } from "@/domain/cell-color"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"

const initial: FormState = { error: null }

export function MonthColorForm({
  cellId,
  year,
  month,
  color,
  locked,
}: {
  cellId: string
  year: number
  month: number
  color: string | null
  locked: boolean
}) {
  const [state, action, pending] = useActionState(setMonthColor, initial)

  return (
    <form action={action} className="mt-2 space-y-2">
      <input type="hidden" name="cellId" value={cellId} />
      <input type="hidden" name="ano" value={year} />
      <input type="hidden" name="mes" value={month} />
      <Label htmlFor={`cor-${cellId}`} className="text-xs">
        Cor do mês
      </Label>
      <select
        id={`cor-${cellId}`}
        name="cor"
        defaultValue={color ?? ""}
        disabled={locked || pending}
        className="flex h-11 w-full rounded-xl border border-input bg-white px-3 text-sm text-ink disabled:opacity-60"
      >
        <option value="">Sem classificação</option>
        {CELL_COLOR_LEGEND.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
      {state.error ? (
        <p className="text-sm text-rose-800" role="alert">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="sm" variant="outline" disabled={locked || pending}>
        {pending ? "Salvando…" : "Salvar cor"}
      </Button>
    </form>
  )
}