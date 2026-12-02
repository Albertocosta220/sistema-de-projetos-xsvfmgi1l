/**
 * Tipos do manual do SIGEF-ME (conteúdo único e atualizável).
 *
 * Todo o texto do manual vive nos módulos de seções (secoesOperacionais /
 * secoesFiscalSistema), reunidos em conteudoManual.ts. Editar o manual =
 * editar somente esses arquivos — a tela /manual e o Assistente IA leem daqui.
 */
export type GrupoManual = 'Operacional' | 'Fiscal' | 'Sistema' | 'Geral'

export interface SecaoManual {
  /** id estável, usado como âncora e na busca. */
  id: string
  titulo: string
  /** Rota da aba que a seção documenta (sem rota = seção geral). */
  rota?: string
  grupo: GrupoManual
  /** "Para que serve" — 1 a 2 frases. */
  paraQueServe: string
  /** "Passo a passo" — passos numerados, um por item. */
  passos: string[]
  /** "Dicas e atenções" — inclui réguas, regras e cuidados. */
  dicas: string[]
}

/** Normaliza para busca: minúsculas e sem acento. */
export function normalizarParaBusca(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

/** Uma seção inteira em um único bloco de texto (para a busca do manual). */
export function textoDaSecao(s: SecaoManual): string {
  return normalizarParaBusca(
    [s.titulo, s.rota ?? '', s.paraQueServe, ...s.passos, ...s.dicas].join(' '),
  )
}

/**
 * Serializa o manual em Markdown — é esse texto que o Assistente IA recebe
 * como contexto na primeira mensagem de cada conversa.
 */
export function manualParaMarkdown(secoes: SecaoManual[]): string {
  const blocos = secoes.map((s) => {
    const titulo = `## ${s.titulo}${s.rota ? ` (rota ${s.rota})` : ''}`
    const passos = s.passos.map((p, i) => `${i + 1}. ${p}`).join('\n')
    const dicas = s.dicas.length
      ? `Dicas e atenções:\n${s.dicas.map((d) => `- ${d}`).join('\n')}`
      : ''
    return [titulo, s.paraQueServe, 'Passo a passo:', passos, dicas]
      .filter((b) => b.trim().length > 0)
      .join('\n\n')
  })
  return [
    '# MANUAL DO SISTEMA SIGEF-ME (AFC-Flow Inventário)',
    'Sistema multiempresa de estoque e fiscal (NF-e, Kardex, Inventário, SPED, Auditoria).',
    ...blocos,
  ].join('\n\n')
}
