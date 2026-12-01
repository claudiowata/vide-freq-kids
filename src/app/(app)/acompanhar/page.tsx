import { connection } from "next/server"
import { KpiRow } from "@/components/kpi-row"
import { ModuleCard } from "@/components/module-card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cellColorFromIndicators } from "@/domain/cell-color"
import { canManageNetwork } from "@/domain/cell-multiplication"
import { panelTotals, rankCells } from "@/domain/panel"
import { getCurrentProfile } from "@/lib/auth"
import { loadMonthSummary } from "../fechamento/load-summary"

function currentMonth(today: Date): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(today)
  return {
    year: Number(parts.find((part) => part.type === "year")?.value),
    month: Number(parts.find((part) => part.type === "month")?.value),
  }
}

export const metadata = { title: "Acompanhar" }

export default async function AcompanharPage() {
  await connection()
  const profile = await getCurrentProfile()
  const { year, month } = currentMonth(new Date())
  const summary = await loadMonthSummary(year, month)
  const totals = panelTotals(summary.cells)
  const ranking = rankCells(summary.cells)
  const canRank = canManageNetwork(profile.role)

  return (
    <div className="grid gap-4">
      {summary.error ? (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">
          {summary.error}
        </p>
      ) : null}
      <KpiRow members={totals.members} visitors={totals.visitors} attendance={totals.attendance} />
      <ModuleCard
        eyebrow={canRank ? "Subárvore" : "Sua célula"}
        title={canRank ? "Ranking do mês" : "Acompanhar"}
      >
        <p className="capitalize">{summary.monthLabel}</p>
        {!summary.error && summary.cells.length === 0 ? (
          <p className="rounded-2xl bg-[#FFF8EE] px-3 py-4 text-sm leading-6 text-ink/75">
            Nenhuma célula aparece para esta conta.
          </p>
        ) : null}
        {summary.cells.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Célula</TableHead>
                <TableHead>%</TableHead>
                <TableHead>M</TableHead>
                <TableHead>V</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(canRank ? ranking : summary.cells).map((cell, index) => {
                const color = cellColorFromIndicators({
                  attendancePercent: cell.indicators.attendancePercent,
                  membersAverage: cell.indicators.membersAverage,
                  visitorsAverage: cell.indicators.visitorsAverage,
                })
                return (
                  <TableRow key={cell.cellId}>
                    <TableCell>{canRank ? index + 1 : "—"}</TableCell>
                    <TableCell className="max-w-40 truncate font-semibold text-ink" title={cell.name}>
                      {cell.name}
                      <span className="mt-1 block truncate text-xs font-normal text-ink/60">
                        {cell.leaderName}
                        {color ? ` · ${color}` : ""}
                      </span>
                    </TableCell>
                    <TableCell>{cell.indicators.attendancePercent ?? "—"}</TableCell>
                    <TableCell>{cell.indicators.membersAverage ?? "—"}</TableCell>
                    <TableCell>{cell.indicators.visitorsAverage ?? "—"}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        ) : null}
        {canRank ? null : (
          <p>O ranking da subárvore aparece para a discipuladora e para quem está acima.</p>
        )}
        <p>
          A cor da célula (verde, azul, vermelha ou bege) ainda não tem regra. O lugar do
          cálculo existe e, por enquanto, não pinta ninguém.
        </p>
      </ModuleCard>
    </div>
  )
}
