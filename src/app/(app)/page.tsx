import { connection } from "next/server"
import { AccountDesk } from "@/app/(app)/contas/account-desk"
import { KpiRow } from "@/components/kpi-row"
import { ModuleCard } from "@/components/module-card"
import { PresenceChart } from "@/components/presence-chart"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { panelTotals } from "@/domain/panel"
import { getCurrentProfile } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"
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
  const profile = await getCurrentProfile()
  const { year, month } = currentMonth(new Date())
  const [presence, summary] = await Promise.all([
    loadMonthPresence(),
    loadMonthSummary(year, month),
  ])
  const totals = panelTotals(summary.cells)
  const accounts = profile.role === "admin" ? await loadAccounts() : []

  return (
    <div className="grid gap-4">
      {profile.role === "admin" ? (
        <ModuleCard eyebrow="Contas" title="Administrador da rede">
          <p>
            Você cria e desativa pastoras, discipuladoras e líderes, inclusive um líder
            ainda sem discipuladora e sem célula. A frequência, o fechamento e este
            painel são da rede inteira e ficam só para consulta.
          </p>
          <AccountDesk accounts={accounts} />
        </ModuleCard>
      ) : null}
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

async function loadAccounts() {
  const supabase = await createClient()
  const result = await supabase
    .from("profiles")
    .select("id, full_name, email, role, supervisor_id, active")
    .order("full_name")
  return (result.data ?? []).map((row) => ({
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    supervisorId: row.supervisor_id,
    active: row.active,
  }))
}
