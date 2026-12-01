"use client"

import { useActionState, useMemo, useState } from "react"
import { saveCall, type FormState } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { AttendanceChoice } from "@/domain/child-status"

const initial: FormState = { error: null }

export interface CallChild {
  id: string
  cellId: string
  fullName: string
  sharedCustody: boolean
}

export interface CallCell {
  id: string
  name: string
}

const OPTIONS: { value: AttendanceChoice; label: string; sharedOnly?: boolean }[] = [
  { value: "presente", label: "Presente" },
  { value: "falta", label: "Falta" },
  {
    value: "outro_responsavel",
    label: "Semana com o outro responsável",
    sharedOnly: true,
  },
]

export function CallForm({
  cells,
  childRows,
  today,
}: {
  cells: CallCell[]
  childRows: CallChild[]
  today: string
}) {
  const [state, action, pending] = useActionState(saveCall, initial)
  const [cellId, setCellId] = useState(cells[0]?.id ?? "")
  const [marks, setMarks] = useState<Record<string, AttendanceChoice>>({})
  const listed = useMemo(
    () => childRows.filter((child) => child.cellId === cellId),
    [childRows, cellId],
  )

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="cellId">Célula</Label>
        {cells.length === 0 ? (
          <p id="cellId" className="text-sm text-ink/70">
            Nenhuma célula na sua árvore
          </p>
        ) : (
          <>
            <input type="hidden" name="cellId" value={cellId} />
            <Select value={cellId} onValueChange={setCellId}>
              <SelectTrigger id="cellId" className="h-11 rounded-xl bg-white text-base">
                <SelectValue placeholder="Escolha a célula" />
              </SelectTrigger>
              <SelectContent>
                {cells.map((cell) => (
                  <SelectItem key={cell.id} value={cell.id}>
                    {cell.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="date">Data da célula</Label>
        <Input id="date" name="date" type="date" required defaultValue={today} />
      </div>
      {listed.length === 0 ? (
        <p className="text-sm text-ink/70">Esta célula não tem crianças na sua lista.</p>
      ) : (
        <ul className="space-y-3">
          {listed.map((child) => (
            <li key={child.id} className="rounded-2xl bg-[#FFF8EE] px-3 py-3 ring-1 ring-primary/10">
              <p className="font-semibold text-ink">{child.fullName}</p>
              {marks[child.id] ? (
                <input type="hidden" name={`mark:${child.id}`} value={marks[child.id]} />
              ) : null}
              <RadioGroup
                value={marks[child.id] ?? ""}
                onValueChange={(value) =>
                  setMarks((current) => ({ ...current, [child.id]: value as AttendanceChoice }))
                }
                className="mt-2 grid gap-2"
              >
                {OPTIONS.filter((option) => !option.sharedOnly || child.sharedCustody).map((option) => (
                  <label
                    key={option.value}
                    className="flex min-h-11 items-center gap-3 rounded-full bg-white px-3 text-sm font-semibold text-ink ring-1 ring-primary/15 has-[[data-state=checked]]:bg-primary has-[[data-state=checked]]:text-white"
                  >
                    <RadioGroupItem value={option.value} className="border-current" />
                    {option.label}
                  </label>
                ))}
              </RadioGroup>
            </li>
          ))}
        </ul>
      )}
      {state.error ? (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={pending || cells.length === 0}>
        {pending ? "Salvando…" : "Salvar chamada"}
      </Button>
    </form>
  )
}
