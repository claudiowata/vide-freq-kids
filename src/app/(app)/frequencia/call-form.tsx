"use client"

import { useActionState, useState } from "react"
import { addVisitor, saveCall, type FormState } from "./actions"
import type { CallChildRow } from "./load-call"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { callChoices } from "@/domain/call"
import type { AttendanceChoice, MeetingKind } from "@/domain/child-status"

const initial: FormState = { error: null }

const LABELS: Record<AttendanceChoice, string> = {
  presente: "Presente",
  falta: "Falta",
  outro_responsavel: "Semana com o outro responsável",
}

export function CallForm({
  cellId,
  date,
  kind,
  childRows,
}: {
  cellId: string
  date: string
  kind: MeetingKind
  childRows: CallChildRow[]
}) {
  const [state, action, pending] = useActionState(saveCall, initial)
  const [marks, setMarks] = useState<Record<string, AttendanceChoice>>(() => {
    const initialMarks: Record<string, AttendanceChoice> = {}
    for (const child of childRows) {
      if (child.choice) initialMarks[child.id] = child.choice
    }
    return initialMarks
  })
  const editable = childRows.some((child) => !child.locked)
  const allLocked = childRows.length > 0 && childRows.every((child) => child.locked)

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="cellId" value={cellId} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="tipo" value={kind} />
      {allLocked ? (
        <p className="rounded-xl bg-[#F6EFE4] px-3 py-2 text-sm text-ink" role="status">
          Este mês já foi fechado. A chamada da célula fica só para consulta.
        </p>
      ) : null}
      {childRows.length === 0 ? (
        <p className="rounded-2xl bg-[#FFF8EE] px-3 py-4 text-sm leading-6 text-ink/75">
          {kind === "culto"
            ? "Não há crianças nesta célula para o culto."
            : "Esta célula ainda não tem crianças. Inclua um visitante novo abaixo."}
        </p>
      ) : (
        <ul className="space-y-3">
          {childRows.map((child) => {
            const choices = callChoices(kind, child.sharedCustody)
            return (
              <li key={child.id} className="rounded-2xl bg-[#FFF8EE] px-3 py-3 ring-1 ring-primary/10">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 truncate font-semibold text-ink" title={child.fullName}>
                    {child.fullName}
                  </p>
                  <span className="shrink-0 rounded-full bg-white px-2 py-1 text-xs font-semibold text-primary ring-1 ring-primary/15">
                    {child.status === "membro" ? "Membro" : "Visitante"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink/60">
                  {kind === "culto"
                    ? "O culto não muda este status."
                    : "O status gravado não muda até o fechamento do mês."}
                </p>
                {child.locked ? (
                  <p className="mt-2 text-sm text-ink/75">
                    {child.choice ? LABELS[child.choice] : "Sem marca neste dia."}
                  </p>
                ) : (
                  <>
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
                      {choices.map((choice) => (
                        <label
                          key={choice}
                          className="flex min-h-11 items-center gap-3 rounded-full bg-white px-3 text-sm font-semibold text-ink ring-1 ring-primary/15 has-[[data-state=checked]]:bg-primary has-[[data-state=checked]]:text-white"
                        >
                          <RadioGroupItem value={choice} className="border-current" />
                          {LABELS[choice]}
                        </label>
                      ))}
                    </RadioGroup>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {state.error ? (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={pending || !editable}>
        {pending ? "Salvando…" : kind === "culto" ? "Salvar culto" : "Salvar chamada"}
      </Button>
    </form>
  )
}

export function VisitorForm({ cellId, date }: { cellId: string; date: string }) {
  const [state, action, pending] = useActionState(addVisitor, initial)

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="cellId" value={cellId} />
      <input type="hidden" name="date" value={date} />
      <div className="space-y-2">
        <Label htmlFor="nome">Visitante novo</Label>
        <Input id="nome" name="nome" maxLength={80} required placeholder="Nome da criança" />
      </div>
      {state.error ? (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" variant="outline" className="w-full" disabled={pending}>
        {pending ? "Incluindo…" : "Incluir como visitante e presente"}
      </Button>
    </form>
  )
}
