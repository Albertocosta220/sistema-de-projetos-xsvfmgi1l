import { MANUAL_MARKDOWN, buscarNoManual } from './conteudoManual'
import { NOVIDADES, type NoticiaLegislacao } from './novidades'

/**
 * Contexto completo do agente nativo "Assistente SIGEF": manual inteiro
 * (incluindo as seções de leiaute EFD) + novidades de legislação, em Markdown.
 * Usado pela migração do agente (embutido no texto das instruções).
 */
export const CONTEXTO_AGENTE = [
  MANUAL_MARKDOWN,
  '## NOVIDADES DE LEGISLAÇÃO (aba Novidades)',
  ...NOVIDADES.map(
    (n: NoticiaLegislacao) =>
      `### ${n.titulo} (${n.dataBR}) — categoria: ${n.categoria}\n${n.resumo}\n${n.detalhe}`,
  ),
  'Fontes oficiais: EC 132/2023 (Planalto), LC 214/2025, regulamentos do CGIBS/Receita.',
].join('\n\n')

export { buscarNoManual }
