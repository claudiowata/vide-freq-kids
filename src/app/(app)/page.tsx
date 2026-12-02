import { connection } from "next/server"
import { KpiRow } from "@/components/kpi-row"
import { ModuleCard } from "@/components/module-card"
import { PresenceChart } from "@/components/presence-chart"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { panelTotals } from "@/domain/panel"
import { loadMonthSummary } from "./fechamento/load-summary"
import { loadMonthPresence } from "./presence"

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

export default async function HomePage() {
  await connection()
  const { year, month } = currentMonth(new Date())
  const [presence, summary] = await Promise.all([
    loadMonthPresence(),
    loadMonthSummary(year, month),
  ])
  const totals = panelTotals(summary.cells)

  return (
    <div className="grid gap-4">
      {summary.error ? (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">
          {summary.error}
        </p>
      ) : null}
      <KpiRow members={totals.members} visitors={totals.visitors} attendance={totals.attendance} />
      <ModuleCard eyebrow="Painel" title="A rede deste mês">
        <Tabs defaultValue="presenca">
          <TabsList className="h-11 rounded-full bg-[#F6EFE4] p-1">
            <TabsTrigger value="presenca" className="rounded-full px-4 data-[state=active]:text-ink">
              Presença
            </TabsTrigger>
            <TabsTrigger value="rede" className="rounded-full px-4 data-[state=active]:text-ink">
              Rede
            </TabsTrigger>
          </TabsList>
          <TabsContent value="presenca">
            <PresenceChart
              monthLabel={presence.monthLabel}
              weeks={presence.weeks}
              hasData={presence.hasData}
            />
          </TabsContent>
          <TabsContent value="rede">
            <p>
              Os números acima são as células que esta conta pode ver. A pastora e a
              discipuladora acompanham a subárvore; o líder fica na própria célula.
            </p>
            <p>
              A rede funciona sem pastora. Quando uma pastora entrar, ela se liga acima
              das discipuladoras que já existem.
            </p>
          </TabsContent>
        </Tabs>
      </ModuleCard>
    </div>
  )
}
