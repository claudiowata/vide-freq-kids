"use server"

import { redirect } from "next/navigation"
import { validateManagedAccount, type ManagedRole } from "@/domain/account-admin"
import { createLeadershipAccount } from "@/lib/accounts"
import { getCurrentProfile } from "@/lib/auth"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

export interface FormState {
  error: string | null
}

async function requireAdmin() {
  const profile = await getCurrentProfile()
  if (profile.role !== "admin") {
    return { profile, error: "Só o administrador gerencia contas." as const }
  }
  return { profile, error: null }
}

export async function createManagedAccount(_state: FormState, formData: FormData): Promise<FormState> {
  const gate = await requireAdmin()
  if (gate.error) return { error: gate.error }
  const role = String(formData.get("papel") ?? "") as ManagedRole
  const supervisorId = String(formData.get("superior") ?? "") || null
  const fullName = String(formData.get("nome") ?? "").trim()
  const email = String(formData.get("email") ?? "").trim().toLowerCase()
  const password = String(formData.get("senha") ?? "")
  if (fullName.length < 3) return { error: "Informe o nome completo." }
  if (!email.includes("@")) return { error: "Informe um e-mail válido." }
  if (password.length < 8) return { error: "A senha provisória precisa ter pelo menos 8 caracteres." }
  if (role !== "pastor" && role !== "discipulador" && role !== "lider") {
    return { error: "Escolha pastora, discipuladora ou líder." }
  }

  const supabase = await createClient()
  const people = await supabase.from("profiles").select("id, role")
  const supervisor = people.data?.find((person) => person.id === supervisorId)
  const invalid = validateManagedAccount({
    role,
    supervisorId,
    supervisorRole: supervisor?.role ?? null,
  })
  if (invalid) return { error: invalid }

  try {
    await createLeadershipAccount({
      fullName,
      email,
      password,
      role,
      supervisorId,
      isAdmin: false,
      mustChangePassword: true,
    })
  } catch (error) {
    console.error("createManagedAccount", error)
    const message = error instanceof Error ? error.message : ""
    return { error: message || "Não foi possível criar a conta." }
  }
  redirect("/?aviso=conta")
}

export async function updateManagedAccount(_state: FormState, formData: FormData): Promise<FormState> {
  const gate = await requireAdmin()
  if (gate.error) return { error: gate.error }
  const id = String(formData.get("id") ?? "")
  const role = String(formData.get("papel") ?? "") as ManagedRole
  const supervisorId = String(formData.get("superior") ?? "") || null
  const name = String(formData.get("nome") ?? "").trim()
  const active = formData.get("ativa") === "sim"
  if (!id || name.length < 3) return { error: "Informe o nome da conta." }
  if (role !== "pastor" && role !== "discipulador" && role !== "lider") {
    return { error: "Escolha pastora, discipuladora ou líder." }
  }
  const supabase = await createClient()
  const people = await supabase.from("profiles").select("id, role")
  const supervisor = people.data?.find((person) => person.id === supervisorId)
  const invalid = validateManagedAccount({
    role,
    supervisorId,
    supervisorRole: supervisor?.role ?? null,
  })
  if (invalid) return { error: invalid }
  const saved = await supabase.rpc("atualizar_conta", {
    p_id: id,
    p_nome: name,
    p_ativo: active,
    p_papel: role,
    p_supervisor: supervisorId,
  })
  if (saved.error) {
    console.error("updateManagedAccount", saved.error)
    return { error: saved.error.message }
  }
  redirect("/?aviso=conta")
}

export async function resetManagedPassword(_state: FormState, formData: FormData): Promise<FormState> {
  const gate = await requireAdmin()
  if (gate.error) return { error: gate.error }
  const id = String(formData.get("id") ?? "")
  const password = String(formData.get("senha") ?? "")
  if (password.length < 8) return { error: "A senha provisória precisa ter pelo menos 8 caracteres." }
  try {
    const admin = createAdminClient()
    const updated = await admin.auth.admin.updateUserById(id, {
      password,
      app_metadata: { must_change_password: true },
    })
    if (updated.error) {
      console.error("resetManagedPassword", updated.error)
      return { error: updated.error.message }
    }
    const profile = await admin.from("profiles").update({ must_change_password: true }).eq("id", id)
    if (profile.error) return { error: profile.error.message }
  } catch (error) {
    console.error("resetManagedPassword", error)
    return { error: "Não foi possível redefinir a senha." }
  }
  redirect("/?aviso=senha-redefinida")
}
