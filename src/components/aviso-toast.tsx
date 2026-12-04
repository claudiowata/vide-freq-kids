"use client"

import { useEffect, useRef } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"

const MESSAGES: Record<string, string> = {
  salva: "Chamada salva. O status deste mês não muda até o fechamento.",
  visitante: "Visitante novo incluído na chamada. O status continua visitante.",
  fechado: "Status do mês aplicado na sua árvore.",
  planilha: "Perdidos e faixa do mês salvos.",
  obreira: "Obreira da faixa atualizada.",
  cor: "Classificação do mês salva.",
  "senha-alterada": "Sua senha foi alterada.",
  conta: "Conta da liderança salva.",
  "senha-redefinida": "Senha provisória redefinida.",
}

export function AvisoToast() {
  const params = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const aviso = params.get("aviso")
  const shown = useRef<string | null>(null)

  useEffect(() => {
    if (!aviso) return
    const message = MESSAGES[aviso]
    if (!message) return
    const key = `${pathname}:${aviso}`
    if (shown.current === key) return
    shown.current = key
    toast.success(message)
    const next = new URLSearchParams(params.toString())
    next.delete("aviso")
    const query = next.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }, [aviso, pathname, params, router])

  return null
}
