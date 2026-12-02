import { choiceFromAttendance } from "@/domain/call"
import {
  monthEndIso,
  summarizeCell,
  type CellMonthSummary,
} from "@/domain/closing-sheet"
import { isCellType } from "@/domain/cell-type"
import { scheduleLabel } from "@/domain/closing-sheet"
import { createClient } from "@/lib/supabase/server"

export interface MonthSummary {
  year: number
  month: number
  monthLabel: string
  network: string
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
    network: "Radicais Kids",
    cells: [],
    extras: new Map(),
    error: null,
  }
  const { start, end } = monthBounds(year, month)
  const supabase = await createClient()
  const [cellsResult, childrenResult, leadersResult, reportsResult, meetingsResult] = await Promise.all([
    supabase
      .from("cells")
      .select(
        "id, name, network, cell_type, leader_id, discipulador_id, pastor_id, host_name, trainee_name, weekday, meeting_time, started_on, multiplied_on, is_parallel, color_classification",
      )
      .order("name"),
    supabase
      .from("children")
      .select("id, cell_id, status, mae_convertida, pai_convertido, status_avaliado_ate"),
    supabase.from("profiles").select("id, full_name, obreira_id"),
    supabase
      .from("monthly_reports")
      .select(
        "cell_id, fechado_em, sent_to_encontro, youth_baptized, is_project_cell, bridge_event_visitors, notes, color_classification, perdidos, children_members, youth_members",
      )
      .eq("year", year)
      .eq("month", month),
    supabase.from("meetings").select("id, cell_id, held_on").eq("kind", "celula").gte("held_on", start).lte("held_on", end),
  ])
  if (cellsResult.error || childrenResult.error || meetingsResult.error) {
    return { ...empty, error: "Não foi possível montar o fechamento." }
  }

  const people = new Map((leadersResult.data ?? []).map((person) => [person.id, person.full_name as string]))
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
        cellType: cell.cell_type,
        cellTypeSlug: cell.cell_type,
        leaderName: people.get(cell.leader_id) ?? "Sem líder",
        pastorName: cell.pastor_id ? (people.get(cell.pastor_id) ?? "Sem pastora") : "Sem pastora",
        discipuladoraName: people.get(cell.discipulador_id) ?? "Sem discipuladora",
        network: cell.network || "Radicais Kids",
        hostName: cell.host_name,
        traineeName: cell.trainee_name,
        schedule: scheduleLabel(cell.weekday, cell.meeting_time),
        startedOn: cell.started_on,
        multipliedOn: cell.multiplied_on,
        parallel: cell.is_parallel,
        color: report?.color_classification ?? cell.color_classification,
        obreiraName: people.get(
          (leadersResult.data ?? []).find((person) => person.id === cell.discipulador_id)?.obreira_id ?? "",
        ) ?? null,
        lost: report?.perdidos ?? null,
        reportedChildren: report?.children_members ?? null,
        reportedYouth: report?.youth_members ?? null,
        monthEnd: end,
        children: childrenByCell.get(cell.id) ?? [],
        marks: marksByCell.get(cell.id) ?? [],
        closedOn: report?.fechado_em ?? null,
      }),
    ]
  })

  const networks = [...new Set(cells.map((cell) => cell.network).filter(Boolean))]
  return { ...empty, network: networks[0] ?? "Radicais Kids", cells, extras }
}
