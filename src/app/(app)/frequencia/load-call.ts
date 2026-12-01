import { loadCadastro } from "@/app/(app)/cadastro/load"
import { callIsLocked, choiceFromAttendance, isMeetingKind } from "@/domain/call"
import type { AttendanceChoice, MeetingKind } from "@/domain/child-status"
import { createClient } from "@/lib/supabase/server"

export interface CallChildRow {
  id: string
  fullName: string
  status: "membro" | "visitante"
  sharedCustody: boolean
  choice: AttendanceChoice | null
  locked: boolean
}

export interface LoadedCall {
  cells: { id: string; name: string }[]
  cellId: string
  date: string
  kind: MeetingKind
  children: CallChildRow[]
  error: string | null
}

function todayInSaoPaulo(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date())
}

export async function loadCall(query: {
  celula?: string
  data?: string
  tipo?: string
}): Promise<LoadedCall> {
  const data = await loadCadastro()
  const cells = data.cells.map((cell) => ({ id: cell.id, name: cell.name }))
  const date = /^\d{4}-\d{2}-\d{2}$/.test(query.data ?? "") ? query.data! : todayInSaoPaulo()
  const kind: MeetingKind = query.tipo && isMeetingKind(query.tipo) ? query.tipo : "celula"
  const cellId = cells.some((cell) => cell.id === query.celula) ? query.celula! : (cells[0]?.id ?? "")
  const empty: LoadedCall = { cells, cellId, date, kind, children: [], error: data.cellsError }

  if (!cellId || data.cellsError) return empty

  const roster = data.children.filter((child) => child.cellId === cellId)
  const supabase = await createClient()
  const meeting = await supabase
    .from("meetings")
    .select("id")
    .eq("cell_id", cellId)
    .eq("held_on", date)
    .eq("kind", kind)
    .maybeSingle()
  if (meeting.error) return { ...empty, error: "Não foi possível abrir a chamada desta data." }

  const saved = new Map<string, AttendanceChoice>()
  if (meeting.data?.id) {
    const marks = await supabase
      .from("attendance")
      .select("child_id, present, outro_responsavel")
      .eq("meeting_id", meeting.data.id)
    if (marks.error) return { ...empty, error: "Não foi possível ler a chamada já salva." }
    for (const mark of marks.data ?? []) {
      saved.set(
        mark.child_id,
        choiceFromAttendance({
          present: mark.present === true,
          outroResponsavel: mark.outro_responsavel === true,
        }),
      )
    }
  }

  const evaluated = await supabase
    .from("children")
    .select("id, status_avaliado_ate")
    .eq("cell_id", cellId)
  const through = new Map(
    (evaluated.data ?? []).map((child) => [child.id, child.status_avaliado_ate as string | null]),
  )

  return {
    ...empty,
    children: roster.map((child) => ({
      id: child.id,
      fullName: child.fullName,
      status: child.status,
      sharedCustody: child.sharedCustody,
      choice: saved.get(child.id) ?? null,
      locked: callIsLocked(date, through.get(child.id) ?? null),
    })),
  }
}
