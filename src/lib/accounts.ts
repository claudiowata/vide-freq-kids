import "server-only"

import type { Role } from "@/domain/tree-access"
import { createAdminClient } from "@/lib/supabase/admin"

export interface NewAccount {
  fullName: string
  email: string
  password: string
  role: Role
  supervisorId?: string | null
  isAdmin?: boolean
  mustChangePassword?: boolean
}

export async function createLeadershipAccount(input: NewAccount) {
  const admin = createAdminClient()
  const email = input.email.trim().toLowerCase()
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    app_metadata: {
      role: input.role,
      profile_role: input.role,
      supervisor_id: input.supervisorId ?? null,
      is_admin: input.isAdmin ?? false,
      must_change_password: input.mustChangePassword ?? true,
    },
    user_metadata: { full_name: input.fullName.trim() },
  })

  if (error || !data.user) {
    console.error("createLeadershipAccount", error ?? "usuário ausente")
    throw new Error(error?.message ?? "Não foi possível criar a conta.")
  }

  const expectedAdmin = input.isAdmin ?? false
  const expectedSupervisor = input.supervisorId ?? null
  const saved = await admin
    .from("profiles")
    .select("role, is_admin, supervisor_id")
    .eq("id", data.user.id)
    .maybeSingle()
  if (saved.error || !saved.data) {
    console.error("createLeadershipAccount", saved.error ?? "perfil ausente")
    throw new Error(saved.error?.message ?? "papel da conta ausente no cadastro")
  }
  if (
    saved.data.role !== input.role ||
    saved.data.is_admin !== expectedAdmin ||
    (saved.data.supervisor_id ?? null) !== expectedSupervisor
  ) {
    console.error("createLeadershipAccount", {
      esperado: { role: input.role, isAdmin: expectedAdmin, supervisorId: expectedSupervisor },
      gravado: saved.data,
    })
    throw new Error("A conta foi criada com um papel diferente do pedido.")
  }

  return data.user
}
