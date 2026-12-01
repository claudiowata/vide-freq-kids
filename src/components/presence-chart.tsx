"use client"

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import type { WeekPresence } from "@/domain/presence-weeks"

export function PresenceChart({
  monthLabel,
  weeks,
  hasData,
}: {
  monthLabel: string
  weeks: WeekPresence[]
  hasData: boolean
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm capitalize text-ink/70">{monthLabel}</p>
        <Dialog>
          <DialogTrigger asChild>
            <Button type="button" variant="ghost" size="sm">
              Como ler
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif text-ink">Presenças do mês</DialogTitle>
              <DialogDescription>
                Cada barra conta as presenças de célula que esta conta pode ver. Falta e a
                semana com o outro responsável não entram. O culto também não.
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </div>
      {hasData ? (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeks} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#eadff2" />
              <XAxis
                dataKey="label"
                tick={{ fill: "#5c4578", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "#5c4578", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip cursor={{ fill: "#f4ecfb" }} />
              <Bar dataKey="present" name="Presenças" fill="#682a86" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#FFF8EE] px-4 py-8 text-center ring-1 ring-primary/10">
          <p className="font-serif text-xl text-ink">Nenhuma presença neste mês</p>
          <p className="mt-2 text-sm leading-6 text-ink/70">
            Quando a chamada da célula for lançada, as semanas aparecem aqui. Só entra o que
            esta conta já pode ver.
          </p>
        </div>
      )}
    </div>
  )
}
