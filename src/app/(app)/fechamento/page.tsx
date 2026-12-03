import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"
import { CellColorLegend } from "@/components/cell-color-legend"
import { ModuleCard } from "@/components/module-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { canManageNetwork } from "@/domain/cell-multiplication"
import { getCurrentProfile } from "@/lib/auth"
import { CloseMonthForm } from "./close-form"
import { MonthColorForm } from "./color-form"
import { PlanilhaFieldsForm } from "./planilha-fields"
import { loadMonthSummary } from "./load-summary"

export const metadata = { title: "Fechamento" }

function previousMonth(today: Date): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(today)
  const year = Number(parts.find((part) => part.type === "year")?.value)
  const month = Number(parts.find((part) => part.type === "month")?.value)
  if (month === 1) return { year: year - 1, month: 12 }
  return { year, month: month - 1 }
}

function chosenMonth(query: { ano?: string; mes?: string }, fallback: { year: number; month: number }) {
  const year = Number(query.ano)
  const month = Number(query.mes)
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return fallback
  return { year, month }
}

async function FechamentoScreen({
  searchParams,
}: {
  searchParams: Promise<{ ano?: string; mes?: string }>
}) {
  await connection()
  const query = await searchParams
  const profile = await getCurrentProfile()
  const { year, month } = chosenMonth(query, previousMonth(new Date()))
  const summary = await loadMonthSummary(year, month)
  const closed = summary.cells.length > 0 && summary.cells.every((cell) => cell.closed)

  return (
    <div className="grid gap-4">
      <ModuleCard eyebrow="Mês" title="Fechamento mensal">
        <p>
          M, % e V saem das semanas de célula já lançadas. Semana só com o outro
          responsável não entra. O culto não entra. O status muda aqui, na virada. Um mês
          fechado fica para consulta e para a planilha.
        </p>
        <form action="/fechamento" className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="ver-mes">Mês</Label>
            <Input id="ver-mes" name="mes" type="number" min={1} max={12} required defaultValue={month} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ver-ano">Ano</Label>
            <Input id="ver-ano" name="ano" type="number" min={2000} max={2100} required defaultValue={year} />
          </div>
          <Button type="submit" variant="outline" className="col-span-2 w-full">
            Ver este mês
          </Button>
        </form>
        {summary.error ? (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">
            {summary.error}
          </p>
        ) : null}
        {!summary.error && summary.cells.length === 0 ? (
          <p className="rounded-2xl bg-[#FFF8EE] px-3 py-4 text-sm leading-6 text-ink/75">
            Nenhuma célula aparece para esta conta neste fechamento.
          </p>
        ) : null}
        <CellColorLegend />
        {summary.cells.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Célula</TableHead>
                <TableHead>Membros</TableHead>
                <TableHead>M</TableHead>
                <TableHead>%</TableHead>
                <TableHead>V</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.cells.map((cell) => (
                <TableRow key={cell.cellId}>
                  <TableCell className="max-w-40 truncate font-semibold text-ink" title={cell.name}>
                    {cell.name}
                    <span className="mt-1 block text-xs font-normal text-ink/60">
                      {cell.closed ? "Fechado" : "Aberto"} · {cell.leaderName}
                    </span>
                    {profile.role === "admin" ? null : (
                      <MonthColorForm
                        cellId={cell.cellId}
                        year={year}
                        month={month}
                        color={cell.color}
                        locked={cell.closed}
                      />
                    )}
                  </TableCell>
                  <TableCell>{cell.memberCount}</TableCell>
                  <TableCell>{cell.indicators.membersAverage ?? "—"}</TableCell>
                  <TableCell>{cell.indicators.attendancePercent ?? "—"}</TableCell>
                  <TableCell>{cell.indicators.visitorsAverage ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
        {profile.role !== "admin" && summary.cells.length > 0 ? (
          <div className="grid gap-3">
            {summary.cells.map((cell) => (
              <div key={`${cell.cellId}-campos`} className="rounded-2xl bg-[#FFF8EE] px-3 py-3 ring-1 ring-primary/10">
                <p className="text-sm font-semibold text-ink">{cell.name}</p>
                <PlanilhaFieldsForm
                  cellId={cell.cellId}
                  year={year}
                  month={month}
                  mixed={cell.cellType === "C Mista J"}
                  memberCount={cell.memberCount}
                  lost={cell.lost}
                  childrenMembers={cell.childrenMembers}
                  youthMembers={cell.youthMembers}
                  locked={cell.closed}
                />
              </div>
            ))}
          </div>
        ) : null}
        <Link
          href={`/fechamento/planilha?ano=${year}&mes=${month}`}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-white px-5 text-sm font-semibold text-ink ring-1 ring-primary/15"
        >
          Baixar planilha
        </Link>
        {profile.role === "admin" ? (
          <p>Consulta da rede inteira. O fechamento do mês fica com a discipuladora.</p>
        ) : canManageNetwork(profile.role) ? (
          closed ? (
            <p className="rounded-xl bg-[#F6EFE4] px-3 py-2 text-sm text-ink" role="status">
              Este mês já foi fechado. Os números da subárvore ficam como estão.
            </p>
          ) : (
            <CloseMonthForm year={year} month={month} />
          )
        ) : (
          <p>Quem aplica o status do mês é a discipuladora ou alguém acima dela.</p>
        )}
      </ModuleCard>
    </div>
  )
}

export default function FechamentoPage({
  searchParams,
}: {
  searchParams: Promise<{ ano?: string; mes?: string }>
}) {
  return (
    <Suspense fallback={<p className="text-sm text-ink/70">Abrindo o fechamento…</p>}>
      <FechamentoScreen searchParams={searchParams} />
    </Suspense>
  )
}
