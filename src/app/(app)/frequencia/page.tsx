import { Suspense } from "react"
import { ModuleCard } from "@/components/module-card"
import { loadCadastro } from "@/app/(app)/cadastro/load"
import { CallForm } from "./call-form"

export const metadata = { title: "Frequência" }

function todayInSaoPaulo(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date())
}

async function FrequenciaScreen() {
  const data = await loadCadastro()

  return (
    <div className="grid gap-4">
      <ModuleCard eyebrow="Reunião" title="Registrar frequência">
        <p>
          Quatro presenças seguidas na célula tornam a criança membro e oito faltas
          seguidas devolvem o membro a visitante, mas o status gravado só muda na virada
          do mês. A sequência atravessa meses. O culto não entra. Quem tem guarda
          compartilhada pode marcar a semana com o outro responsável: essa semana não
          conta como presença nem como falta e não quebra a sequência.
        </p>
        <CallForm
          cells={data.cells.map((cell) => ({ id: cell.id, name: cell.name }))}
          childRows={data.children.map((child) => ({
            id: child.id,
            cellId: child.cellId,
            fullName: child.fullName,
            sharedCustody: child.sharedCustody,
          }))}
          today={todayInSaoPaulo()}
        />
      </ModuleCard>
    </div>
  )
}

export default function FrequenciaPage() {
  return (
    <Suspense fallback={<p className="text-sm text-ink/70">Abrindo a chamada…</p>}>
      <FrequenciaScreen />
    </Suspense>
  )
}
