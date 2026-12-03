/**
 * Novidades de legislação exibidas na aba /novidades — cards de atualizações
 * fiscais (Reforma Tributária, EFD etc.). Para publicar uma novidade nova,
 * adicione um item a NOVIDADES: data em ISO (AAAA-MM-DD), dataBR formatada,
 * categoria, resumo curto e detalhe completo. A tela ordena pela data.
 */

export interface NoticiaLegislacao {
  id: string
  /** Data da publicação/entrada em vigor, ISO (AAAA-MM-DD). */
  data: string
  /** Data formatada para exibição (pt-BR). */
  dataBR: string
  titulo: string
  categoria: 'Reforma Tributária' | 'EFD ICMS/IPI' | 'EFD Contribuições' | 'EFD IBS/CBS' | 'SEFAZ'
  /** Resumo de 1–2 frases exibido no card. */
  resumo: string
  /** Detalhamento completo (parágrafos separados por \n\n). */
  detalhe: string
  /** Fonte oficial (norma, artigo, número). */
  fonte: string
}

export const NOVIDADES: NoticiaLegislacao[] = [
  {
    id: 'reforma-2026-teste',
    data: '2026-01-01',
    dataBR: 'jan/2026',
    titulo: 'Reforma Tributária: começa o ano-teste do IBS/CBS (2026)',
    categoria: 'Reforma Tributária',
    resumo:
      'Inicia a fase de teste da Reforma: alíquotas de 0,9% de CBS e 0,1% de IBS nas notas, com valores compensáveis ou restituíveis — sem recolhimento efetivo em 2026.',
    detalhe:
      'A EC 132/2023 e a LC 214/2025 definem 2026 como ano de teste do IBS e da CBS.\n\n' +
      'Empresas emissoras de NF-e na maioria dos regimes passam a destacar CBS (0,9%) e IBS (0,1%) nos documentos fiscais e a entregar a escrituração do IBS/CBS, exceto ME/SMEI optantes pelo Simples Nacional.\n\n' +
      'No SIGEF, as notas importadas com esses campos já entram no Kardex normalmente; acompanhe a aba Reforma Tributária para o enquadramento dos itens.',
    fonte: 'EC 132/2023, art. 133 do ADCT; LC 214/2025',
  },
  {
    id: 'reforma-transicao-2027-2033',
    data: '2026-01-01',
    dataBR: 'transição 2026–2033',
    titulo: 'Calendário da transição gradual até 2033',
    categoria: 'Reforma Tributária',
    resumo:
      '2027 extingue PIS/COFINS e inicia a CBS plena; de 2029 a 2032 ICMS e ISS são reduzidos gradualmente; em 2033 apenas IBS, CBS e IS continuam existindo.',
    detalhe:
      'Cronograma (LC 214/2025):\n\n' +
      '• 2026 — ano-teste: CBS 0,9% e IBS 0,1%, sem recolhimento.\n\n' +
      '• 2027 — extinção de PIS e COFINS; CBS passa a ser cobrada à alíquota plena. O IS (Imposto Seletivo) começa.\n\n' +
      '• 2029 a 2032 — redução gradual das alíquotas de ICMS e ISS: 90% → 80% → 70% → 60% → 50% → 40%, enquanto o IBS sobe na mesma proporção.\n\n' +
      '• 2033 — fim de ICMS, ISS, PIS e COFINS; restam IBS, CBS e IS.\n\n' +
      'Impacto no SIGEF: o de-para e o Kardex continuam a mesma base; a régua A06 passa a considerar também CBS/IBS na dedução de tributos do custo.',
    fonte: 'LC 214/2025, arts. 372 a 379 (anexo do cronograma)',
  },
  {
    id: 'efd-ibs-cbs-leiaute',
    data: '2026-01-01',
    dataBR: 'jan/2026',
    titulo: 'EFD IBS/CBS: novo leiaute unificado de escrituração',
    categoria: 'EFD IBS/CBS',
    resumo:
      'O novo arquivo unifica a escrituração de ICMS, IPI, PIS e COFINS em um único leiaute, com blocos próprios de apuração da CBS e do IBS por UF e município.',
    detalhe:
      'O leiaute da EFD IBS/CBS mantém o formato TXT com campos separados por pipe, mas unifica a apuração:\n\n' +
      '• Bloco C/D/F — documentos com CST/CFOP do IBS/CBS.\n\n' +
      '• Bloco E — apuração da CBS (E100/E110) e do IBS por UF/município (E400/E410), refletindo a competência compartilhada.\n\n' +
      '• Bloco G — créditos presumidos (ex.: sobre salário).\n\n' +
      '• Blocos H e K — inventário e produção/estoque, iguais ao formato atual.\n\n' +
      'No SIGEF, a aba SPED TXT continua gerando a EFD ICMS/IPI nas competências atuais; a geração do arquivo novo será habilitada na competência correspondente. Veja a seção de leiaute no Manual.',
    fonte: 'LC 214/2025; regulamento do CGIBS',
  },
  {
    id: 'efd-icms-ipi-ajustes-2026',
    data: '2026-01-01',
    dataBR: 'jan/2026',
    titulo: 'EFD ICMS/IPI: ajustes de leiaute e Blocos K e H na competência 2026',
    categoria: 'EFD ICMS/IPI',
    resumo:
      'Leiaute da EFD ICMS/IPI segue em vigor com pequenos ajustes de registro; Blocos H e K continuam obrigatórios para contribuintes com inventário e produção.',
    detalhe:
      'A EFD ICMS/IPI (Guia Prático EFD versão 3.1.x) mantém a estrutura de Blocos 0, C, E, H e K:\n\n' +
      '• C100/C170 — notas e itens, com COD_SIT 00 (autorizada) e 02 (cancelada).\n\n' +
      '• E100/E110 — apuração mensal do ICMS.\n\n' +
      '• H005/H010 — inventário físico na data de fechamento.\n\n' +
      '• K100/K200 — produção e estoque escriturado.\n\n' +
      'No SIGEF, o SPED TXT gera todos esses registros da competência selecionada; use o Visualizador de leiaute para conferir campo a campo antes de entregar.',
    fonte: 'Guia Prático EFD ICMS/IPI v3.1.x (Confaz/Receita)',
  },
  {
    id: 'efd-contribuicoes-pis-cofins-2026',
    data: '2026-01-01',
    dataBR: 'jan/2026',
    titulo: 'EFD Contribuições: PIS/COFINS seguem até 2026 — créditos em revisão',
    categoria: 'EFD Contribuições',
    resumo:
      'A EFD Contribuições continua obrigatória normalmente em 2026; em 2027 PIS e COFINS são extintos e substituídos pela CBS, encerrando a entrega do arquivo.',
    detalhe:
      'A EFD Contribuições (blocos 0, A, C, D, F e M) segue sendo entregue mensalmente em 2026, com os créditos de PIS e COFINS calculados como hoje.\n\n' +
      'De 2027 em diante, com a CBS plena, a escrituração de PIS/COFINS deixa de existir e passa a ser feita no leiaute unificado do IBS/CBS.\n\n' +
      'Recomendação: confira agora os créditos registrados em M100/M105 e M500/M505 — a transição vai exigir o inventário de créditos remanescentes.',
    fonte: 'LC 214/2025, art. 373; Guia Prático EFD Contribuições',
  },
  {
    id: 'sefaz-dfe-intervalo',
    data: '2026-01-01',
    dataBR: 'jan/2026',
    titulo: 'SEFAZ: rejeição 656 por consumo indevido do web service DF-e',
    categoria: 'SEFAZ',
    resumo:
      'Consultas DF-e em intervalo menor que o mínimo configurado geram a rejeição 656 — o sistema registra a ocorrência A11 na Auditoria e respeita o intervalo entre consultas.',
    detalhe:
      'O web service de Distribuição DF-e da SEFAZ rejeita consultas repetidas sem incremento de NSU (rejeição 656 "Consumo indevido").\n\n' +
      'No SIGEF, o intervalo mínimo entre consultas é configurado em Configurações (rota /configuracoes) e a régua A11 aponta a ocorrência quando o consumo indevido é detectado.\n\n' +
      'Recomendação: mantenha o intervalo em pelo menos 1 hora entre consultas ao mesmo CNPJ, e consulte sempre com o certificado A1 ativo.',
    fonte: 'Manual de Distribuição DF-e (SEFAZ); rejeição 656',
  },
]
