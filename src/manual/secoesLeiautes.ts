import type { SecaoManual } from './tipos'

/**
 * Seções de LEIAUTE dos arquivos SPED (EFD) do manual — passo a passo por
 * bloco/registro para conferência campo a campo. Usadas pela tela /manual e
 * pelo Assistente IA (via conteudoManual).
 */
export const SECOES_LEIAUTES: SecaoManual[] = [
  {
    id: 'leiaute-efd-icms-ipi',
    titulo: 'Leiaute EFD ICMS/IPI',
    rota: '/sped',
    grupo: 'Fiscal',
    paraQueServe:
      'Entender a estrutura do arquivo TXT da EFD ICMS/IPI (SPED Fiscal): blocos 0, C, E, H e K, registros principais e o papel de cada campo conferido no Visualizador do SPED TXT.',
    passos: [
      'O arquivo é TXT com uma linha por registro: campos separados por pipe "|", o primeiro campo é sempre o código do registro (ex.: |C100|) e o último fecha com outro pipe.',
      'Bloco 0 — abertura, identificação e cadastros: 0000 (dados do arquivo e do contribuinte: CNPJ, UF, IE, período), 0005 (fantasia/endereço), 0150 (participantes/fornecedores e clientes), 0190 (unidades) e 0200 (itens/produtos com NCM e unidade).',
      'Bloco C — documentos fiscais: C100 é a NF-e (chave, modelo 55, situação COD_SIT 00 autorizada ou 02 cancelada, VL_DOC); C170 são os ITENS da nota, irmãos de C100, com quantidades, VL_ITEM, CST_ICMS, CFOP, ALIQ_ICMS e BC_ICMS.',
      'Bloco E — apuração do ICMS e do IPI: E100 (período de apuração), E110 (cálculo do ICMS a recolher: saldo credor, débitos, créditos, imposto a recolher) e E200/E500 quando há ST.',
      'Bloco H — inventário físico: H005 (total do estoque na data e motivo do inventário) e H010 (um registro por item: código, unidade, quantidade, valor unitário e valor do item).',
      'Bloco K — controle da produção e do estoque: K100 (período), K200 (estoque escriturado por produto na data final) e demais registros quando há industrialização.',
      'Bloco 9 — totalização e encerramento: 9001 (abertura), 9900 (um registro por tipo usado, com a quantidade de linhas) e 9990/9999 (fechamento com o total geral de linhas).',
      'No sistema, a aba SPED TXT gera os blocos 0, C, H, K e 9 na competência selecionada; use o Visualizador para conferir cada campo com a posição inicial–final na linha.',
    ],
    dicas: [
      'Notas PROCESSADAS geram C100 COD_SIT 00 com C170; CANCELADAS geram C100 COD_SIT 02 SEM C170; demais status ficam fora do arquivo.',
      'A régua A12 confere o Bloco H (H010) contra o K200 antes da entrega — rodar o Inventário antes de gerar o TXT.',
      'C990 e Bloco 9 recalculam sozinhos no gerador: nunca conte ou edite linhas à mão.',
      'O leiaute completo está em spedLeiaute.ts (função analisarArquivoSped), a mesma fonte do Visualizador campo a campo.',
    ],
  },
  {
    id: 'leiaute-efd-contribuicoes',
    titulo: 'Leiaute EFD Contribuições (PIS/COFINS)',
    rota: '/sped',
    grupo: 'Fiscal',
    paraQueServe:
      'Entender a estrutura do arquivo TXT da EFD Contribuições (PIS/COFINS, regime não cumulativo ou cumulativo) e quais blocos o arquivo traz, para conferir os créditos e as contribuições apuradas.',
    passos: [
      'O arquivo é TXT com uma linha por registro, campos separados por pipe "|", no mesmo formato da EFD ICMS/IPI.',
      'Bloco 0 — abertura e cadastros: 0000 (CNPJ, período, tipo de escrituração — centralizada ou descentralizada), 0110 (regime de apuração), 0111 (receitas por regime), 0150 (participantes) e 0200 (itens).',
      'Bloco A — serviços tomados/prestados: A100 (documentos de serviço — NFS-e etc.) e A170 (itens do serviço).',
      'Bloco C — mercadorias: C100 (NF-e, com VL_DOC) e C170 (itens, com ALIQ_COFINS, ALIQ_PIS, VL_BC_COFINS e VL_BC_PIS) — a mesma base de notas importadas no SIGEF.',
      'Bloco D — cupom e transportes: D100 (CTe/DAT) e D190 (registros analíticos por CST/CFOP).',
      'Bloco F — demais documentos e operações: F100 (operações que não geram documento fiscal, ex.: energia, aquisições de Exterior) e F120/F130 (créditos por inventário/ativação).',
      'Bloco M — apuração: M100 (crédito de PIS por código 101/201/301 etc.), M105 (detalhamento da base de crédito), M200 (consolidação do PIS: total de débitos, créditos e contribuição a recolher), M500/M505 (crédito de COFINS) e M600 (consolidação da COFINS).',
      'Bloco 1/M990 — fechamento: 9900 com a quantidade de linhas por registro e 9990/9999 encerrando o arquivo.',
      'No sistema, a base de documentos é a mesma do Kardex (notas importadas e processadas); os blocos A, D e F dependem de documentos que o SIGEF não recebe (serviços, transporte) — a conferência é de C100/C170 e dos totais M200/M600.',
    ],
    dicas: [
      'Os créditos de PIS/COFINS saem das aquisições com CST entradas 50/55/56/60/70/90 — confira a natureza do crédito em M105 antes de aprove o valor.',
      'A régua A06 (dedução indevida de tributos no custo) vale para ICMS/PIS/COFINS (e IBS/CBS na Reforma): os tributos destacados na NF-e não entram no custo de aquisição.',
      'A unificação com a EFD ICMS/IPI é a direção da Reforma Tributária — acompanhe a aba Novidades para o calendário do IBS/CBS.',
    ],
  },
  {
    id: 'leiaute-efd-ibs-cbs',
    titulo: 'Leiaute EFD IBS/CBS (Reforma Tributária)',
    rota: '/reforma',
    grupo: 'Fiscal',
    paraQueServe:
      'Entender o novo leiaute da EFD do IBS e da CBS da Reforma Tributária (EC 132/2023 e LC 214/2025): o que muda em relação à EFD ICMS/IPI, o calendário de transição 2026–2033 e os blocos/registros do novo arquivo.',
    passos: [
      'O arquivo continua TXT, campos separados por pipe "|", mas o leiaute é UNIFICADO: um só documento substitui EFD ICMS/IPI, EFD Contribuições e a apuração separada de PIS/COFINS na medida em que os impostos entram na transição.',
      '2026 é o ANO-TESTE: alíquotas de 0,9% (CBS) e 0,1% (IBS) e entrega obrigatória da escrituração pela maioria dos contribuintes (exceto ME/SMEI no Simples). Os valores são compensáveis ou restituíveis, sem recolhimento em 2026.',
      'Transição gradual (LC 214/2025): 2027 extingue PIS/COFINS e nasce a CBS plena; 2029–2032 reduzem gradualmente ICMS/ISS (90% → 80% → 70% → 60% → 50% → 40% das alíquotas antigas) enquanto o IBS sobe; 2033 encerra ICMS/ISS/PIS/COFINS — só IBS, CBS e IS.',
      'Blocos principais do novo leiaute: Bloco 0 (cadastros — mesmo padrão), Bloco C/D/F (documentos, agora com CST/CFOP do IBS/CBS e o campo do imposto selecionado IS-IBS-CBS), Bloco G (créditos presumidos, ex.: salário), Bloco H (inventário físico) e Bloco K (produção e estoque).',
      'Registros-chave: C100/C170 (itens com base de cálculo e CST do IBS/CBS), E100/E110 (apuração unificada da CBS), E400/E410 (apuração do IBS por UF/município — competência compartilhada), M100/M200 (créditos e totalização) e o Bloco 9 (fechamento).',
      'No SIGEF, acompanhe a aba Reforma Tributária (rota /reforma) e as Novidades: quando o leiaute do IBS/CBS for publicado em produção, a aba SPED TXT passa a gerar o arquivo novo na competência correspondente.',
      'Para se preparar: mantenha o de-para e o Kardex corretos — a base de itens e saldos do IBS/CBS é a mesma do estoque escriturado hoje.',
    ],
    dicas: [
      'Em 2026 o arquivo-teste é obrigatório para a maioria dos contribuintes: prepare o de-para, o cadastro de CST do IBS/CBS e a régua A06 (tributos fora do custo) já considerando CBS/IBS.',
      'A CBS substitui PIS/COFINS em 2027; até lá a EFD Contribuições continua sendo entregue normalmente.',
      'O conteúdo informativo não substitui a fonte oficial (EC 132/2023, LC 214/2025, regulamentos do CGIBS e da Receita): confirme sempre antes de aplicar.',
      'Compartilhado: o IBS tem alíquota de referência estadual e municipal — a escrituração informa a repartição no registro de apuração E4xx.',
    ],
  },
]
