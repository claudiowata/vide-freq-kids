import type { AttendanceChoice, MeetingKind } from "@/domain/child-status"

export function isMeetingKind(value: string): value is MeetingKind {
  return value === "celula" || value === "culto"
}

export function callChoices(kind: MeetingKind, sharedCustody: boolean): AttendanceChoice[] {
  if (kind === "culto") return ["presente", "falta"]
  if (sharedCustody) return ["presente", "falta", "outro_responsavel"]
  return ["presente", "falta"]
}

/** A chamada da célula fica travada quando a data já entrou num mês avaliado. */
export function callIsLocked(heldOn: string, evaluatedThrough: string | null): boolean {
  if (!evaluatedThrough) return false
  return heldOn <= evaluatedThrough
}

export function choiceFromAttendance(row: {
  present: boolean
  outroResponsavel: boolean
}): AttendanceChoice {
  if (row.outroResponsavel) return "outro_responsavel"
  return row.present ? "presente" : "falta"
}

export function validateVisitorName(name: string): string | null {
  const trimmed = name.trim()
  if (trimmed.length < 2) return "Informe o nome do visitante."
  if (trimmed.length > 80) return "O nome do visitante é longo demais."
  return null
}
