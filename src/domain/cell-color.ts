export const CELL_COLORS = ["verde", "azul", "vermelha", "bege"] as const

export type CellColor = (typeof CELL_COLORS)[number]

/**
 * Ponto de extensão da cor da célula.
 * A regra verde/azul/vermelha/bege ainda não é conhecida, então o cálculo
 * devolve null em vez de inventar uma faixa.
 */
export function cellColorFromIndicators(input: {
  attendancePercent: number | null
  membersAverage: number | null
  visitorsAverage: number | null
}): CellColor | null {
  void input.attendancePercent
  void input.membersAverage
  void input.visitorsAverage
  return null
}
