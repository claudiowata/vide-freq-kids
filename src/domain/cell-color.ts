export const CELL_COLORS = ["bege", "azul", "vermelha", "verde"] as const

export type CellColor = (typeof CELL_COLORS)[number]

export const CELL_COLOR_LEGEND: Array<{ id: CellColor; label: string; hint: string; fill: string }> = [
  {
    id: "bege",
    label: "BEGE",
    hint: "Recém-aberta: 1 mês ou embrião.",
    fill: "#996600",
  },
  {
    id: "azul",
    label: "AZUL",
    hint: "Normal e saudável: tem líder, LT e o lugar comporta.",
    fill: "#0070C0",
  },
  {
    id: "vermelha",
    label: "VERMELHA",
    hint: "Com problemas: fechou, líder saiu ou mudou, sem LT, anfitrião saiu, ou pronta para multiplicar sem auxiliar.",
    fill: "#FF0000",
  },
  {
    id: "verde",
    label: "VERDE",
    hint: "Pronta para multiplicar: líder e LT, casa para a nova e anfitrião.",
    fill: "#92D050",
  },
]

export function isCellColor(value: string): value is CellColor {
  return (CELL_COLORS as readonly string[]).includes(value)
}

export function cellColorLabel(value: string | null): string | null {
  if (!value || !isCellColor(value)) return null
  return CELL_COLOR_LEGEND.find((item) => item.id === value)?.label ?? null
}
