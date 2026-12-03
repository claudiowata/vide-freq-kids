import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"
import { ModuleCard } from "@/components/module-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getCurrentProfile } from "@/lib/auth"
import { CallForm, VisitorForm } from "./call-form"
import { loadCall } from "./load-call"

export const metadata = { title: "Frequência" }

function href(query: { celula: string; data: string; tipo: "celula" | "culto" }): string {
  const params = new URLSearchParams(query)
  return `/frequencia?${params.toString()}`
}

async function FrequenciaScreen({
  searchParams,
}: {
  searchParams: Promise<{ celula?: string; data?: string; tipo?: string }>
}) {
  await connection()
  const profile = await getCurrentProfile()
  const query = await searchParams
  const call = await loadCall(query)
  const readOnly = profile.role === "admin"

  return (
    <div className="grid gap-4">
      <ModuleCard eyebrow="Reunião" title={readOnly ? "Frequência da rede" : "Registrar frequência"}>
        <p>
          Na célula, marque presença, falta ou, na guarda compartilhada, a semana com o
          outro responsável. O status de membro ou visitante fica parado até o fechamento
          do mês. O culto é outra chamada e não entra nessa conta.
        </p>
        {call.error ? (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">
            {call.error}
          </p>
        ) : null}
        {call.cells.length === 0 && !call.error ? (
          <p className="rounded-2xl bg-[#FFF8EE] px-3 py-4 text-sm leading-6 text-ink/75">
            Nenhuma célula aparece para esta conta. A chamada fica com quem vê a célula.
          </p>
        ) : null}
        {call.cells.length > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href={href({ celula: call.cellId, data: call.date, tipo: "celula" })}
                className={`flex min-h-11 items-center justify-center rounded-full text-sm font-semibold ${
                  call.kind === "celula" ? "bg-primary text-white" : "bg-white text-ink ring-1 ring-primary/15"
                }`}
                aria-current={call.kind === "celula" ? "page" : undefined}
              >
                Célula
              </Link>
              <Link
                href={href({ celula: call.cellId, data: call.date, tipo: "culto" })}
                className={`flex min-h-11 items-center justify-center rounded-full text-sm font-semibold ${
                  call.kind === "culto" ? "bg-primary text-white" : "bg-white text-ink ring-1 ring-primary/15"
                }`}
                aria-current={call.kind === "culto" ? "page" : undefined}
              >
                Culto
              </Link>
            </div>
            <form action="/frequencia" className="grid gap-3">
              <input type="hidden" name="tipo" value={call.kind} />
              <div className="space-y-2">
                <Label htmlFor="celula">Célula</Label>
                <select
                  id="celula"
                  name="celula"
                  defaultValue={call.cellId}
                  className="flex h-11 w-full rounded-xl border border-input bg-white px-3 text-base text-ink"
                >
                  {call.cells.map((cell) => (
                    <option key={cell.id} value={cell.id}>
                      {cell.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="data">Data</Label>
                <Input id="data" name="data" type="date" required defaultValue={call.date} />
              </div>
              <Button type="submit" variant="outline" className="w-full">
                Abrir esta data
              </Button>
            </form>
            {readOnly ? (
              <ul className="space-y-2">
                {call.children.map((child) => (
                  <li key={child.id} className="rounded-2xl bg-[#FFF8EE] px-3 py-3 text-sm text-ink">
                    <span className="font-semibold">{child.fullName}</span>
                    <span className="mt-1 block text-ink/65">
                      {child.status === "membro" ? "Membro" : "Visitante"}
                      {child.choice ? ` · ${child.choice}` : " · sem marcação nesta data"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <CallForm
                cellId={call.cellId}
                date={call.date}
                kind={call.kind}
                childRows={call.children}
              />
            )}
          </>
        ) : null}
      </ModuleCard>
      {!readOnly && call.kind === "celula" && call.cellId && !call.children.some((child) => child.locked) ? (
        <ModuleCard eyebrow="Primeira vez" title="Visitante novo">
          <p>Quem chega pela primeira vez entra como visitante e já fica presente nesta célula.</p>
          <VisitorForm cellId={call.cellId} date={call.date} />
        </ModuleCard>
      ) : null}
    </div>
  )
}

export default function FrequenciaPage({
  searchParams,
}: {
  searchParams: Promise<{ celula?: string; data?: string; tipo?: string }>
}) {
  return (
    <Suspense fallback={<p className="text-sm text-ink/70">Abrindo a chamada…</p>}>
      <FrequenciaScreen searchParams={searchParams} />
    </Suspense>
  )
}
