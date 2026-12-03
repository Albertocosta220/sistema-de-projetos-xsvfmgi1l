import type { SecaoManual } from './tipos'
import { SECOES_OPERACIONAIS } from './secoesOperacionais'
import { SECOES_FISCAL_SISTEMA } from './secoesFiscalSistema'
import { SECOES_LEIAUTES } from './secoesLeiautes'
import { manualParaMarkdown, normalizarParaBusca, textoDaSecao } from './tipos'

export type { SecaoManual, GrupoManual } from './tipos'

/**
 * Conteúdo único do manual do SIGEF-ME — reúnido aqui para a tela /manual e
 * para o Assistente IA. Editar as seções nos arquivos irmãos é a única forma
 * de atualizar o manual (não é preciso tocar na tela nem no agente).
 */
export const CONTEUDO_MANUAL: SecaoManual[] = [
  ...SECOES_OPERACIONAIS,
  ...SECOES_FISCAL_SISTEMA,
  ...SECOES_LEIAUTES,
]

/** Manual inteiro em Markdown (contexto do agente nativo). */
export const MANUAL_MARKDOWN = manualParaMarkdown(CONTEUDO_MANUAL)

/** Busca por texto em todo o manual (título, rota, passos e dicas), sem acento. */
export function buscarNoManual(termo: string): SecaoManual[] {
  const t = normalizarParaBusca(termo)
  if (!t) return CONTEUDO_MANUAL
  return CONTEUDO_MANUAL.filter((s) => textoDaSecao(s).includes(t))
}
