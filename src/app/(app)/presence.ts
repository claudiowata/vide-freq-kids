import { connection } from "next/server"
import { countPresentByWeek, hasPresence, type WeekPresence } from "@/domain/presence-weeks"
import { getPublicSupabaseEnv } from "@/lib/env"
import { createClient } from "@/lib/supabase/server"

export interface MonthPresence {
  monthLabel: string
  weeks: WeekPresence[]
  hasData: boolean
}

function monthWindow(today: Date): { start: string; end: string; label: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(today)
  const year = Number(parts.find((part) => part.type === "year")?.value)
  const month = Number(parts.find((part) => part.type === "month")?.value)
  const start = `${year}-${String(month).padStart(2, "0")}-01`
  const endDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const end = `${year}-${String(month).padStart(2, "0")}-${String(endDay).padStart(2, "0")}`
  const label = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    month: "long",
    year: "numeric",
  }).format(today)
  return { start, end, label }
}

export async function loadMonthPresence(): Promise<MonthPresence> {
  await connection()
  const today = new Date()
  const window = monthWindow(today)
  const empty: MonthPresence = {
    monthLabel: window.label,
    weeks: countPresentByWeek([]),
    hasData: false,
  }
  if (!getPublicSupabaseEnv()) return empty

  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("attendance")
      .select("present, meetings!inner(held_on, kind)")
      .eq("meetings.kind", "celula")
      .gte("meetings.held_on", window.start)
      .lte("meetings.held_on", window.end)

    if (error || !data) return empty

    const rows = data.flatMap((row) => {
      const meeting = row.meetings as { held_on?: string } | { held_on?: string }[] | null
      const heldOn = Array.isArray(meeting) ? meeting[0]?.held_on : meeting?.held_on
      if (!heldOn) return []
      return [{ heldOn, present: row.present === true }]
    })
    const weeks = countPresentByWeek(rows)
    return { monthLabel: window.label, weeks, hasData: hasPresence(weeks) }
  } catch {
    return empty
  }
}
