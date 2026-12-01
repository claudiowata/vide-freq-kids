import { ModuleCard } from "@/components/module-card"
import { PresenceChart } from "@/components/presence-chart"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { loadMonthPresence } from "./presence"

export default async function HomePage() {
  const presence = await loadMonthPresence()

  return (
    <ModuleCard eyebrow="Painel" title="A rede Radicais Kids entra aqui">
      <Tabs defaultValue="rede">
        <TabsList className="h-11 rounded-full bg-[#F6EFE4] p-1">
          <TabsTrigger value="rede" className="rounded-full px-4 data-[state=active]:text-ink">
            Rede
          </TabsTrigger>
          <TabsTrigger value="presenca" className="rounded-full px-4 data-[state=active]:text-ink">
            Presença
          </TabsTrigger>
        </TabsList>
        <TabsContent value="rede">
          <p>
            A lista de células e cultos pendentes da semana fica nesta tela na próxima
            etapa. A base já guarda a hierarquia, a ficha e a regra de visitante e membro.
          </p>
          <p>
            A rede funciona sem pastora: a discipuladora pode ser a raiz. Quando uma
            pastora entrar, ela se liga acima das discipuladoras que já existem.
          </p>
        </TabsContent>
        <TabsContent value="presenca">
          <PresenceChart
            monthLabel={presence.monthLabel}
            weeks={presence.weeks}
            hasData={presence.hasData}
          />
        </TabsContent>
      </Tabs>
    </ModuleCard>
  )
}
