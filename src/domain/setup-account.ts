const JWT = /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g
const KEY = /\b(?:sb_secret|sb_publishable|service_role|anon)_[A-Za-z0-9._-]+/g
const BEARER = /bearer\s+\S+/gi

export function stripSetupSecrets(message: string): string {
  return message.replace(JWT, "[redigido]").replace(KEY, "[redigido]").replace(BEARER, "bearer [redigido]").trim()
}

export function messageForSetupFailure(raw: string): string {
  const message = stripSetupSecrets(raw)
  if (/duplicate|unique|already|profiles_one_admin_root/i.test(message)) {
    return "A rede já foi configurada. Entre com o e-mail da discipuladora."
  }
  if (/líder precisa de um discipulador/i.test(message)) {
    return "Não foi possível criar a primeira conta: líder precisa de um discipulador."
  }
  if (/papel da conta ausente no cadastro/i.test(message)) {
    return "Não foi possível criar a primeira conta: papel da conta ausente no cadastro."
  }
  if (/papel da conta inválido/i.test(message)) {
    return "Não foi possível criar a primeira conta: papel da conta inválido."
  }
  if (!message) return "Não foi possível criar a primeira conta: erro sem detalhe."
  return `Não foi possível criar a primeira conta: ${message}`
}
