"use server"

import { redirect } from "next/navigation"
import { isCellColor } from "@/domain/cell-color"
import { faixaIsConsistent, perdidosIsValid, type CellMonthSummary } from "@/domain/closing-sheet"
import { createClient } from "@/lib/supabase/server"
import { loadMonthSummary } from "./load-summary"

export interface FormState {
  error: string | null
}

function readable(message: string): string {
  const text = message.replace(/^.*ERROR:\s*/i, "").trim()
  return text || "Não foi possível fechar o mês."
}

function weekValue(week: CellMonthSummary["weeks"][number], side: "members" | "visitors"): number | null {
  return week ? week[side] : null
}

export async function closeMonth(_state: FormState, formData: FormData): Promise<FormState> {
  const year = Number(formData.get("ano"))
  const month = Number(formData.get("mes"))
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return { error: "Informe um mês válido." }
  }
  const summary = await loadMonthSummary(year, month)
  if (summary.error) return { error: summary.error }
  const open = summary.cells.filter((cell) => !cell.closed)
  if (summary.cells.length > 0 && open.length === 0) {
    return { error: "Este mês já foi fechado." }
  }

  const supabase = await createClient()
  if (open.length > 0) {
    const saved = await supabase.from("monthly_reports").upsert(
      open.map((cell) => ({
        cell_id: cell.cellId,
        year,
        month,
        members_count: cell.memberCount,
        w1_members: weekValue(cell.weeks[0], "members"),
        w1_visitors: weekValue(cell.weeks[0], "visitors"),
        w2_members: weekValue(cell.weeks[1], "members"),
        w2_visitors: weekValue(cell.weeks[1], "visitors"),
        w3_members: weekValue(cell.weeks[2], "members"),
        w3_visitors: weekValue(cell.weeks[2], "visitors"),
        w4_members: weekValue(cell.weeks[3], "members"),
        w4_visitors: weekValue(cell.weeks[3], "visitors"),
        w5_members: weekValue(cell.weeks[4], "members"),
        w5_visitors: weekValue(cell.weeks[4], "visitors"),
        mothers_converted: cell.mothers,
        fathers_converted: cell.fathers,
        ...(cell.cellType === "C Mista J" &&
        cell.childrenMembers !== null &&
        cell.youthMembers !== null &&
        !faixaIsConsistent(cell.childrenMembers, cell.youthMembers, cell.memberCount)
          ? { children_members: null, youth_members: null }
          : {}),
        fechado_em: new Date().toISOString(),
      })),
      { onConflict: "cell_id,year,month" },
    )
    if (saved.error) return { error: readable(saved.error.message) }
  }

  const { error } = await supabase.rpc("fechar_status_do_mes", { p_ano: year, p_mes: month })
  if (error) return { error: readable(error.message) }
  const params = new URLSearchParams({
    ano: String(year),
    mes: String(month),
    aviso: "fechado",
  })
  redirect(`/fechamento?${params.toString()}`)
}

export async function setMonthColor(_state: FormState, formData: FormData): Promise<FormState> {
  const year = Number(formData.get("ano"))
  const month = Number(formData.get("mes"))
  const cellId = String(formData.get("cellId") ?? "")
  const color = String(formData.get("cor") ?? "")
  if (!cellId) return { error: "Escolha a célula." }
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return { error: "Informe um mês válido." }
  }
  if (color && !isCellColor(color)) return { error: "Escolha bege, azul, vermelha ou verde." }

  const summary = await loadMonthSummary(year, month)
  if (summary.error) return { error: summary.error }
  const cell = summary.cells.find((item) => item.cellId === cellId)
  if (!cell) return { error: "Essa célula não está na sua árvore." }
  if (cell.closed) return { error: "Este mês já foi fechado." }

  const supabase = await createClient()
  const saved = await supabase.from("monthly_reports").upsert(
    {
      cell_id: cellId,
      year,
      month,
      color_classification: color || null,
    },
    { onConflict: "cell_id,year,month" },
  )
  if (saved.error) return { error: readable(saved.error.message) }
  const params = new URLSearchParams({
    ano: String(year),
    mes: String(month),
    aviso: "cor",
  })
  redirect(`/fechamento?${params.toString()}`)
}

export async function savePlanilhaFields(_state: FormState, formData: FormData): Promise<FormState> {
  const year = Number(formData.get("ano"))
  const month = Number(formData.get("mes"))
  const cellId = String(formData.get("cellId") ?? "")
  const mixed = formData.get("mista") === "sim"
  const perdidosRaw = String(formData.get("perdidos") ?? "").trim()
  const perdidos = perdidosRaw === "" ? null : Number(perdidosRaw)
  const childrenRaw = String(formData.get("criancas") ?? "").trim()
  const youthRaw = String(formData.get("juvenis") ?? "").trim()
  const children = childrenRaw === "" ? null : Number(childrenRaw)
  const youth = youthRaw === "" ? null : Number(youthRaw)
  if (!cellId) return { error: "Escolha a célula." }
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return { error: "Informe um mês válido." }
  }
  if (!perdidosIsValid(perdidos)) return { error: "Perdidos é um número inteiro a partir de zero." }

  const summary = await loadMonthSummary(year, month)
  if (summary.error) return { error: summary.error }
  const cell = summary.cells.find((item) => item.cellId === cellId)
  if (!cell) return { error: "Essa célula não está na sua árvore." }
  if (cell.closed) return { error: "Este mês já foi fechado." }
  if (mixed && !faixaIsConsistent(children, youth, cell.memberCount)) {
    return { error: `Crianças e juvenis precisam somar Qtd.Mem (${cell.memberCount}).` }
  }

  const supabase = await createClient()
  const saved = await supabase.from("monthly_reports").upsert(
    {
      cell_id: cellId,
      year,
      month,
      perdidos,
      ...(mixed
        ? {
            children_members: children,
            youth_members: youth,
            members_count: cell.memberCount,
          }
        : {}),
    },
    { onConflict: "cell_id,year,month" },
  )
  if (saved.error) return { error: readable(saved.error.message) }
  const params = new URLSearchParams({
    ano: String(year),
    mes: String(month),
    aviso: "planilha",
  })
  redirect(`/fechamento?${params.toString()}`)
}
