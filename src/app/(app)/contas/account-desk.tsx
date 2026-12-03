"use client"

import { useActionState } from "react"
import {
  createManagedAccount,
  resetManagedPassword,
  updateManagedAccount,
  type FormState,
} from "./actions"
import { PasswordField } from "@/components/password-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const initial: FormState = { error: null }

export interface AccountRow {
  id: string
  fullName: string
  email: string
  role: string
  supervisorId: string | null
  active: boolean
}

const roles = [
  { value: "pastor", label: "Pastora" },
  { value: "discipulador", label: "Discipuladora" },
  { value: "lider", label: "Líder" },
] as const

export function AccountDesk({ accounts }: { accounts: AccountRow[] }) {
  const superiors = accounts.filter(
    (account) => account.active && (account.role === "pastor" || account.role === "discipulador"),
  )
  const [created, create, creating] = useActionState(createManagedAccount, initial)

  return (
    <div className="grid gap-4">
      <form action={create} className="grid gap-3">
        <div className="space-y-2">
          <Label htmlFor="nome">Nome</Label>
          <Input id="nome" name="nome" required minLength={3} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email-conta">E-mail</Label>
          <Input id="email-conta" name="email" type="email" required />
        </div>
        <PasswordField id="senha-conta" name="senha" label="Senha provisória" autoComplete="new-password" minLength={8} required />
        <div className="space-y-2">
          <Label htmlFor="papel">Papel</Label>
          <select id="papel" name="papel" className="flex h-11 w-full rounded-xl border border-input bg-white px-3 text-sm" defaultValue="lider">
            {roles.map((role) => (
              <option key={role.value} value={role.value}>{role.label}</option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="superior">Superior</Label>
          <select id="superior" name="superior" className="flex h-11 w-full rounded-xl border border-input bg-white px-3 text-sm" defaultValue="">
            <option value="">Sem superior por enquanto</option>
            {superiors.map((account) => (
              <option key={account.id} value={account.id}>
                {account.fullName}
              </option>
            ))}
          </select>
          <p className="text-xs leading-5 text-ink/65">
            Pastora fica sem superior. Discipuladora pode ficar na raiz ou sob uma pastora.
            Líder pode nascer sem discipuladora e sem célula.
          </p>
        </div>
        {created.error ? <p className="text-sm text-rose-800" role="alert">{created.error}</p> : null}
        <Button type="submit" disabled={creating}>{creating ? "Criando…" : "Criar conta"}</Button>
      </form>
      <ul className="grid gap-3">
        {accounts.filter((account) => account.role !== "admin").map((account) => (
          <li key={account.id} className="rounded-2xl bg-[#FFF8EE] px-3 py-3 ring-1 ring-primary/10">
            <AccountEditor account={account} superiors={superiors} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function AccountEditor({
  account,
  superiors,
}: {
  account: AccountRow
  superiors: AccountRow[]
}) {
  const [updated, update, updating] = useActionState(updateManagedAccount, initial)
  const [reset, resetPassword, resetting] = useActionState(resetManagedPassword, initial)
  return (
    <div className="grid gap-3">
      <form action={update} className="grid gap-2">
        <input type="hidden" name="id" value={account.id} />
        <p className="text-sm font-semibold text-ink">{account.email}</p>
        <Label htmlFor={`nome-${account.id}`}>Nome</Label>
        <Input id={`nome-${account.id}`} name="nome" defaultValue={account.fullName} required minLength={3} />
        <Label htmlFor={`papel-${account.id}`}>Papel</Label>
        <select id={`papel-${account.id}`} name="papel" defaultValue={account.role} className="flex h-11 w-full rounded-xl border border-input bg-white px-3 text-sm">
          {roles.map((role) => (
            <option key={role.value} value={role.value}>{role.label}</option>
          ))}
        </select>
        <Label htmlFor={`superior-${account.id}`}>Superior</Label>
        <select id={`superior-${account.id}`} name="superior" defaultValue={account.supervisorId ?? ""} className="flex h-11 w-full rounded-xl border border-input bg-white px-3 text-sm">
          <option value="">Sem superior</option>
          {superiors.filter((person) => person.id !== account.id).map((person) => (
            <option key={person.id} value={person.id}>{person.fullName}</option>
          ))}
        </select>
        <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
          <input type="checkbox" name="ativa" value="sim" defaultChecked={account.active} />
          Conta ativa
        </label>
        {updated.error ? <p className="text-sm text-rose-800" role="alert">{updated.error}</p> : null}
        <Button type="submit" variant="outline" size="sm" disabled={updating}>
          {updating ? "Salvando…" : "Salvar conta"}
        </Button>
      </form>
      <form action={resetPassword} className="grid gap-2">
        <input type="hidden" name="id" value={account.id} />
        <PasswordField id={`senha-${account.id}`} name="senha" label="Nova senha provisória" autoComplete="new-password" minLength={8} required />
        {reset.error ? <p className="text-sm text-rose-800" role="alert">{reset.error}</p> : null}
        <Button type="submit" variant="outline" size="sm" disabled={resetting}>
          {resetting ? "Redefinindo…" : "Redefinir senha"}
        </Button>
      </form>
    </div>
  )
}
