/**
 * Histórico do Assistente SIGEF, persistido por usuário no localStorage
 * (chave sigef-assistente-chat:<usuarioId>). Compartilhado pela tela
 * /assistente e pelo painel flutuante — mesma conversa nos dois lugares.
 */

/** Uma mensagem do chat do assistente (tipo fonte do projeto — sem ciclos). */
export interface MensagemChat {
  id: string
  papel: 'usuario' | 'agente'
  texto: string
  quando: string
  erro?: boolean
}

export const CHAVE_HISTORICO = 'sigef-assistente-chat'

export const CHAVE_POR_USUARIO = (usuarioId: string) => `${CHAVE_HISTORICO}:${usuarioId}`

export function novoId(): string {
  return `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function agora(): string {
  return new Date().toISOString()
}

export function rotuloHora(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

export function lerHistorico(usuarioId: string): MensagemChat[] {
  try {
    const raw = localStorage.getItem(CHAVE_POR_USUARIO(usuarioId))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (m): m is MensagemChat =>
        typeof m === 'object' &&
        m !== null &&
        typeof (m as MensagemChat).id === 'string' &&
        typeof (m as MensagemChat).texto === 'string' &&
        ((m as MensagemChat).papel === 'usuario' || (m as MensagemChat).papel === 'agente'),
    )
  } catch {
    return []
  }
}

export function salvarHistorico(usuarioId: string, mensagens: MensagemChat[]): void {
  try {
    localStorage.setItem(CHAVE_POR_USUARIO(usuarioId), JSON.stringify(mensagens.slice(-200)))
  } catch {
    // Cota cheia: o chat segue funcionando em memória, sem persistir.
  }
}

export function limparHistorico(usuarioId: string): void {
  try {
    localStorage.removeItem(CHAVE_POR_USUARIO(usuarioId))
  } catch {
    // Sem persistência: o chat segue em memória.
  }
}

export function cnMensagem(papel: 'usuario' | 'agente'): string {
  return papel === 'usuario'
    ? 'ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-[#2563EB] px-4 py-2 text-white'
    : 'mr-auto max-w-[85%] rounded-2xl rounded-bl-sm bg-[#EFF6FF] px-4 py-2 text-[#1E293B]'
}
