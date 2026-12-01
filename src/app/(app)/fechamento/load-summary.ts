import { choiceFromAttendance } from "@/domain/call"
import {
  monthEndIso,
  summarizeCell,
  type CellMonthSummary,
} from "@/domain/closing-sheet"
import { CELL_TYPE_LABELS, isCellType } from "@/domain/cell-type"
import { createClient } from "@/lib/supabase/server"

export interface MonthSummary {
  year: number
  month: number
  monthLabel: string
  cells: CellMonthSummary[]
  extras: Map<
    string,
    {
      sentToEncontro: number | null
      youthBaptized: number | null
      projectCell: boolean | null
      bridgeVisitors: number | null
      notes: string | null
    }
  >
  error: string | null
}

function monthBounds(year: number, month: number): { start: string; end: string } {
  const start = `${year}-${String(month).padStart(2, "0")}-01`
  return { start, end: monthEndIso(year, month) }
}

export async function loadMonthSummary(year: number, month: number): Promise<MonthSummary> {
  const label = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)))
  const empty: MonthSummary = {
    year,
    month,
    monthLabel: label,
    cells: [],
    extras: new Map(),
    error: null,
  }
  const { start, end } = monthBounds(year, month)
  const supabase = await createClient()
  const [cellsResult, childrenResult, leadersResult, reportsResult, meetingsResult] = await Promise.all([
    supabase.from("cells").select("id, name, cell_type, leader_id, is_parallel, color_classification").order("name"),
    supabase
      .from("children")
      .select("id, cell_id, status, mae_convertida, pai_convertido, status_avaliado_ate"),
    supabase.from("profiles").select("id, full_name").eq("role", "lider"),
    supabase
      .from("monthly_reports")
      .select(
        "cell_id, fechado_em, sent_to_encontro, youth_baptized, is_project_cell, bridge_event_visitors, notes",
      )
      .eq("year", year)
      .eq("month", month),
    supabase.from("meetings").select("id, cell_id, held_on").eq("kind", "celula").gte("held_on", start).lte("held_on", end),
  ])
  if (cellsResult.error || childrenResult.error || meetingsResult.error) {
    return { ...empty, error: "Não foi possível montar o fechamento." }
  }

  const leaders = new Map((leadersResult.data ?? []).map((leader) => [leader.id, leader.full_name as string]))
  const meetingCell = new Map((meetingsResult.data ?? []).map((meeting) => [meeting.id as string, {
    cellId: meeting.cell_id as string,
    heldOn: meeting.held_on as string,
  }]))
  const meetingIds = [...meetingCell.keys()]
  const attendance = meetingIds.length
    ? await supabase
        .from("attendance")
        .select("meeting_id, child_id, present, outro_responsavel")
        .in("meeting_id", meetingIds)
    : { data: [], error: null }
  if (attendance.error) return { ...empty, error: "Não foi possível ler a chamada do mês." }

  const marksByCell = new Map<string, MonthSummary["cells"][number] extends never ? never : Array<{
    childId: string
    heldOn: string
    choice: "presente" | "falta" | "outro_responsavel"
  }>>()
  for (const row of attendance.data ?? []) {
    const meeting = meetingCell.get(row.meeting_id)
    if (!meeting) continue
    const list = marksByCell.get(meeting.cellId) ?? []
    list.push({
      childId: row.child_id,
      heldOn: meeting.heldOn,
      choice: choiceFromAttendance({
        present: row.present === true,
        outroResponsavel: row.outro_responsavel === true,
      }),
    })
    marksByCell.set(meeting.cellId, list)
  }

  const childrenByCell = new Map<string, Array<{
    id: string
    status: "membro" | "visitante"
    motherConverted: boolean
    fatherConverted: boolean
    evaluatedThrough: string | null
  }>>()
  for (const child of childrenResult.data ?? []) {
    if (child.status !== "membro" && child.status !== "visitante") continue
    const list = childrenByCell.get(child.cell_id) ?? []
    list.push({
      id: child.id,
      status: child.status,
      motherConverted: child.mae_convertida === true,
      fatherConverted: child.pai_convertido === true,
      evaluatedThrough: child.status_avaliado_ate,
    })
    childrenByCell.set(child.cell_id, list)
  }

  const reports = new Map((reportsResult.data ?? []).map((report) => [report.cell_id as string, report]))
  const extras: MonthSummary["extras"] = new Map()
  const cells = (cellsResult.data ?? []).flatMap((cell) => {
    if (!isCellType(cell.cell_type)) return []
    const report = reports.get(cell.id)
    extras.set(cell.id, {
      sentToEncontro: report?.sent_to_encontro ?? null,
      youthBaptized: report?.youth_baptized ?? null,
      projectCell: report?.is_project_cell ?? null,
      bridgeVisitors: report?.bridge_event_visitors ?? null,
      notes: report?.notes ?? null,
    })
    return [
      summarizeCell({
        cellId: cell.id,
        name: cell.name?.trim() || "Célula sem nome",
        cellType: CELL_TYPE_LABELS[cell.cell_type],
        leaderName: leaders.get(cell.leader_id) ?? "Sem líder",
        parallel: cell.is_parallel,
        color: cell.color_classification,
        monthEnd: end,
        children: childrenByCell.get(cell.id) ?? [],
        marks: marksByCell.get(cell.id) ?? [],
        closedOn: report?.fechado_em ?? null,
      }),
    ]
  })

  return { ...empty, cells, extras }
}
