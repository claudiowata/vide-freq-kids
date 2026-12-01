"use server"

import { redirect } from "next/navigation"
import { callIsLocked, isMeetingKind, validateVisitorName } from "@/domain/call"
import type { AttendanceChoice, MeetingKind } from "@/domain/child-status"
import { createClient } from "@/lib/supabase/server"

export interface FormState {
  error: string | null
}

const CHOICES = new Set<AttendanceChoice>(["presente", "falta", "outro_responsavel"])

function readable(message: string): string {
  const text = message.replace(/^.*ERROR:\s*/i, "").trim()
  return text || "Não foi possível salvar a chamada."
}

function callPath(cellId: string, date: string, kind: MeetingKind, aviso: string): string {
  const params = new URLSearchParams({ celula: cellId, data: date, tipo: kind, aviso })
  return `/frequencia?${params.toString()}`
}

async function meetingId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  cellId: string,
  date: string,
  kind: MeetingKind,
): Promise<{ id: string } | { error: string }> {
  const existing = await supabase
    .from("meetings")
    .select("id")
    .eq("cell_id", cellId)
    .eq("held_on", date)
    .eq("kind", kind)
    .maybeSingle()
  if (existing.error) return { error: readable(existing.error.message) }
  if (existing.data?.id) return { id: existing.data.id }
  const created = await supabase
    .from("meetings")
    .insert({ cell_id: cellId, held_on: date, kind })
    .select("id")
    .single()
  if (created.error || !created.data) return { error: readable(created.error?.message ?? "") }
  return { id: created.data.id }
}

export async function saveCall(_state: FormState, formData: FormData): Promise<FormState> {
  const cellId = String(formData.get("cellId") ?? "")
  const date = String(formData.get("date") ?? "")
  const kindValue = String(formData.get("tipo") ?? "")
  if (!cellId) return { error: "Escolha a célula." }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Informe a data da célula." }
  if (!isMeetingKind(kindValue)) return { error: "Escolha célula ou culto." }
  const kind = kindValue

  const marks: { childId: string; choice: AttendanceChoice }[] = []
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("mark:")) continue
    const choice = String(value)
    if (!CHOICES.has(choice as AttendanceChoice)) return { error: "Marca de chamada inválida." }
    if (kind === "culto" && choice === "outro_responsavel") {
      return { error: "A semana com o outro responsável vale só na célula." }
    }
    marks.push({ childId: key.slice("mark:".length), choice: choice as AttendanceChoice })
  }
  if (marks.length === 0) return { error: "Marque ao menos uma criança." }

  const supabase = await createClient()
  const { data: children, error: childrenError } = await supabase
    .from("children")
    .select("id, guarda_compartilhada, status_avaliado_ate")
    .eq("cell_id", cellId)
  if (childrenError) return { error: readable(childrenError.message) }

  const roster = new Map(
    (children ?? []).map((child) => [
      child.id,
      {
        shared: child.guarda_compartilhada === true,
        locked: callIsLocked(date, child.status_avaliado_ate),
      },
    ]),
  )
  for (const mark of marks) {
    const child = roster.get(mark.childId)
    if (!child) return { error: "Há criança que não está nesta célula." }
    if (child.locked && kind === "celula") {
      return { error: "O mês já foi fechado e a chamada da célula não muda." }
    }
    if (mark.choice === "outro_responsavel" && !child.shared) {
      return { error: "Semana com o outro responsável só vale com guarda compartilhada." }
    }
  }

  const meeting = await meetingId(supabase, cellId, date, kind)
  if ("error" in meeting) return { error: meeting.error }

  const rows = marks.map((mark) => ({
    meeting_id: meeting.id,
    child_id: mark.childId,
    present: mark.choice === "presente",
    outro_responsavel: mark.choice === "outro_responsavel",
  }))
  const saved = await supabase.from("attendance").upsert(rows, { onConflict: "meeting_id,child_id" })
  if (saved.error) return { error: readable(saved.error.message) }
  redirect(callPath(cellId, date, kind, "salva"))
}

export async function addVisitor(_state: FormState, formData: FormData): Promise<FormState> {
  const cellId = String(formData.get("cellId") ?? "")
  const date = String(formData.get("date") ?? "")
  const name = String(formData.get("nome") ?? "")
  const invalid = validateVisitorName(name)
  if (!cellId) return { error: "Escolha a célula." }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Informe a data da célula." }
  if (invalid) return { error: invalid }

  const supabase = await createClient()
  const closed = await supabase
    .from("children")
    .select("id")
    .eq("cell_id", cellId)
    .gte("status_avaliado_ate", date)
    .limit(1)
  if (closed.error) return { error: readable(closed.error.message) }
  if ((closed.data ?? []).length > 0) {
    return { error: "O mês já foi fechado e a chamada da célula não muda." }
  }

  const created = await supabase
    .from("children")
    .insert({ cell_id: cellId, full_name: name.trim() })
    .select("id")
    .single()
  if (created.error || !created.data) return { error: readable(created.error?.message ?? "") }

  const meeting = await meetingId(supabase, cellId, date, "celula")
  if ("error" in meeting) return { error: meeting.error }
  const saved = await supabase.from("attendance").insert({
    meeting_id: meeting.id,
    child_id: created.data.id,
    present: true,
    outro_responsavel: false,
  })
  if (saved.error) return { error: readable(saved.error.message) }
  redirect(callPath(cellId, date, "celula", "visitante"))
}
