import { workbookBuffer } from "../workbook"
import { loadMonthSummary } from "../load-summary"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const year = Number(url.searchParams.get("ano"))
  const month = Number(url.searchParams.get("mes"))
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return new Response("Mês inválido.", { status: 400 })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return new Response("É preciso entrar.", { status: 401 })

  const summary = await loadMonthSummary(year, month)
  if (summary.error) return new Response(summary.error, { status: 500 })
  const body = await workbookBuffer({
    year,
    month,
    network: summary.network,
    cells: summary.cells,
    extras: summary.extras,
  })
  const file = `fechamento-${year}-${String(month).padStart(2, "0")}.xlsx`
  return new Response(Buffer.from(body), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${file}"`,
    },
  })
}
