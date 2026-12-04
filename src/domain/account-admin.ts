import type { Role } from "@/domain/tree-access"

export type ManagedRole = "pastor" | "discipulador" | "lider"

export function validateManagedAccount(input: {
  role: ManagedRole
  supervisorId: string | null
  supervisorRole: Role | null
}): string | null {
  if (input.role === "pastor") {
    if (input.supervisorId) return "Pastora não tem superior."
    return null
  }
  if (input.supervisorRole === "admin") return "O administrador não entra na hierarquia."
  if (input.role === "discipulador") {
    if (!input.supervisorId) return null
    if (input.supervisorRole === "pastor" || input.supervisorRole === "discipulador") return null
    return "A discipuladora responde a uma pastora ou a outra discipuladora."
  }
  if (!input.supervisorId) return null
  if (input.supervisorRole === "discipulador") return null
  return "O líder, quando tem superior, responde a uma discipuladora."
}
