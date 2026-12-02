import type { SecaoManual } from './tipos'

/**
 * Seções Operacionais do manual (Painel, Importar, Produtos, Kardex,
 * Ajuste Automático, Inventário, Bloco K, SPED). Editar aqui = atualizar o
 * manual na tela /manual e no Assistente IA na próxima compilação.
 */
export const SECOES_OPERACIONAIS: SecaoManual[] = [
  {
    id: 'painel',
    titulo: 'Painel',
    rota: '/',
    grupo: 'Operacional',
    paraQueServe:
      'Visão geral do sistema: empresas cadastradas, totais de documentos e movimentações, alertas de estoque e pendências fiscais. É a primeira tela após o login.',
    passos: [
      'Ao entrar, o Painel lista todas as empresas sincronizadas no banco compartilhado — o contador "N empresa(s)" aparece no topo, ao lado do seletor de empresa ativa.',
      'Escolha a empresa ativa no seletor do topo: todas as outras telas (Kardex, Inventário, SPED…) passam a trabalhar com os dados dela.',
      'Leia os cartões de indicadores: documentos importados, itens com divergência, pendências de de-para e alertas de estoque mínimo.',
      'Use os atalhos dos cartões para ir direto à aba correspondente (Importar, Produtos, Kardex) quando um indicador pedir ação.',
      'Se aparecer o onboarding de primeira empresa, cadastre a primeira empresa para liberar as demais telas.',
    ],
    dicas: [
      'A empresa ativa fica salva neste navegador: ao recarregar (F5) você volta à mesma empresa, mesmo com o banco compartilhado.',
      'Empresas criadas por outro usuário no mesmo endereço aparecem automaticamente — a base é compartilhada.',
      'Se o contador mostrar 0 empresa(s) com dados já importados, aguarde a hidratação do banco (alguns segundos) e recarregue.',
    ],
  },
  {
    id: 'importar',
    titulo: 'Importar (XMLs de NF-e)',
    rota: '/importar',
    grupo: 'Operacional',
    paraQueServe:
      'Importar XMLs de NF-e (entrada e saída), conferir o espelho da nota, processar em lote para o Kardex e tratar cancelamentos.',
    passos: [
      'Clique em "Selecionar XMLs" (ou arraste os arquivos) e escolha um ou vários XMLs de NF-e.',
      'Cada arquivo é analisado: chave de acesso, tipo (entrada/saída), participantes, itens e valores aparecem na lista de documentos.',
      'Abra o espelho da nota (botão de detalhes) para conferir emitente, destinatário, produtos, tributos e protocolo antes de processar.',
      'Clique em "Processar em lote" para escriturar as notas: os itens entram no Kardex cronológico e no Inventário.',
      'Itens sem vínculo com o catálogo ficam como pendências de de-para — resolva-as na aba Produtos (De-Para) e reprocesse.',
      'Para cancelamento, importe o XML do evento de cancelamento: a nota é marcada como CANCELADA e o Kardex é recalculado.',
    ],
    dicas: [
      'A deduplicação é na entrada: um XML cuja chave de acesso já existe na store é descartado (ocorrência A01 no console) — nunca é gravado duas vezes.',
      'Notas PROCESSADAS geram C100 COD_SIT 00 com C170 no SPED; CANCELADAS geram C100 COD_SIT 02 sem C170; os demais status ficam fora do arquivo.',
      'Itens com regra NAO_VINCULA_ESTOQUE não geram pendência de de-para nem movimentam estoque.',
      'Se um XML falhar ao importar, verifique se é um XML completo de NF-e (não o DANFE em PDF nem o recibo).',
    ],
  },
  {
    id: 'produtos',
    titulo: 'Produtos (De-Para)',
    rota: '/produtos',
    grupo: 'Operacional',
    paraQueServe:
      'Manter o catálogo de produtos e vincular os códigos que os fornecedores usam na NF-e (cProd) aos itens do seu inventário — o "de-para".',
    passos: [
      'Abra a aba e veja a lista de produtos do catálogo da empresa ativa, com unidade, NCM e saldo atual.',
      'Use a busca por código/descrição para achar o item que chegou em NF-e com código de fornecedor diferente.',
      'No vínculo de de-para, informe o cProd do fornecedor + CNPJ e o produto do catálogo correspondente — as próximas notas com esse par vinculam sozinhas.',
      'Use "Vínculos automáticos" para o sistema sugerir pares encontrados nas notas importadas (mesma descrição/unidade) e aprove-os em lote.',
      'Para criar o catálogo em massa, use a importação por planilha (XLSX/CSV) — itens "SEM CORRESPONDÊNCIA" ficam marcados para revisão (régo A13).',
      'Configure Regras CFOP (aba própria, grupo Fiscal) para transformar automaticamente CFOPs de entrada em CFOPs de saída.',
    ],
    dicas: [
      'Sem de-para, o item fica como pendência BLOQUEANTE (régo A02) e não entra no estoque — o Kardex reprocessa depois que o vínculo é salvo.',
      'Fator de conversão 0 ou absurdo (≥1000x) dispara a régo A07: confira a unidade da NF-e (uCom) contra a unidade de estoque.',
      'As regras CFOP são entidades próprias: cadastre uma regra por CFOP de origem, e o sistema aplica o destino nas notas seguintes.',
    ],
  },
  {
    id: 'kardex',
    titulo: 'Kardex (movimentações)',
    rota: '/kardex',
    grupo: 'Operacional',
    paraQueServe:
      'Ficha de estoque de cada produto: entradas, saídas e saldo linha a linha, na ordem cronológica, com custo médio. É a base do Inventário e do Bloco K.',
    passos: [
      'Selecione a competência (mês/ano) no seletor — o Kardex mostra as movimentações daquela competência.',
      'Busque o produto para ver a ficha completa: data, documento, entrada, saída e saldo acumulado.',
      'Quando uma saída deixaria o saldo negativo, a linha fica com a flag clicável "Saldo negativo · déficit" — clique nela para abrir o Ajuste Automático.',
      'No Ajuste Automático (tela /ajustes aberta pela flag), o débito já vem pré-lançado na conta 3.3.9.01 com o valor do déficit.',
      'Informe APENAS a conta de crédito (3.3.9.02 — Ajustes de Inventário — Crédito é a conta padrão).',
      'Clique em "Gravar": o lançamento é salvo, você volta ao Kardex na linha ajustada e ela sai da lista de déficits.',
      'Repita para a próxima flag até zerar os déficits da competência.',
    ],
    dicas: [
      'REGRA DE SALDO NEGATIVO EM VIGOR: dentro do dia, saldo positivo anterior − todos os saldos negativos em sequência do dia = saldo negativo a corrigir. Exemplo CH-1040 em 01/10/2026: 40 − 55 = 15.',
      'O Kardex é cronológico e se recalcula sozinho quando o de-para é salvo, uma nota é cancelada ou um ajuste é gravado — nunca edite movimentos à mão.',
      'A régo A03 (bloqueante) impede saída que deixaria o saldo físico abaixo de zero na linha do tempo.',
      'A flag só aparece para produtos com déficit REAL apurado pela regra em vigor; saldos negativos já corrigidos não geram flag nova.',
    ],
  },
  {
    id: 'ajuste-automatico',
    titulo: 'Ajuste Automático (ciclo completo)',
    grupo: 'Operacional',
    paraQueServe:
      'Corrigir déficits de saldo negativo apontados pelo Kardex com partidas dobradas: débito na origem (saldo insuficiente) e crédito no destino, em ciclo contínuo até zerar as flags.',
    passos: [
      'No Kardex, clique na flag "Saldo negativo · déficit" da linha com problema — a tela de Ajustes abre com o prefill automático (produto, competência e valor já preenchidos).',
      'O destino fica travado (só crédito livre): o débito 3.3.9.01 já vem pré-lançado com o valor do déficit.',
      'Escolha a conta de crédito (por padrão 3.3.9.02) e confira o histórico do lançamento.',
      'Clique em "Gravar ajuste": o razonete recebe a partida dobrada (débito na 3.3.9.01, crédito na 3.3.9.02).',
      'Você volta ao /kardex na linha ajustada (via state.produtoAjustado) — a flag some dessa linha.',
      'Clique na próxima flag e repita o ciclo até não restar nenhuma.',
    ],
    dicas: [
      'Cada ajuste gravado gera DUAS partidas (débito + crédito no mesmo valor) na conta 3.3.9.01 / 3.3.9.02 — o razonete fecha em zero.',
      'O ajuste estornado mantém o par original para auditoria e lança o par invertido (débito↔crédito) — nada é apagado.',
      'O valor do ajuste é o déficit apurado pela regra em vigor (saldo positivo anterior − negativos em sequência do dia). Exemplo CH-1040: 40 − 55 = 15.',
      'Ao gravar, conte ao Assistente IA "o que aquele lançamento faz": ele explica que é uma correção de déficit com partida dobrada nessas contas.',
    ],
  },
  {
    id: 'inventario',
    titulo: 'Inventário',
    rota: '/inventario',
    grupo: 'Operacional',
    paraQueServe:
      'Posição de estoque por produto na competência: saldos calculados do Kardex, divergências de contagem física e o relatório do mês (entradas, saídas, ajustes e saldo final).',
    passos: [
      'Selecione a competência e veja a lista de produtos com saldo do Kardex, custo médio e valor total.',
      'Registre a contagem física dos itens e o sistema aponta a divergência (régo A04, aviso) entre escriturado e contado.',
      'Aprove ou rejeite as divergências (ação "Aprovar ajuste de inventário", permissão específica).',
      'Abra o relatório do mês para ver entradas, saídas, ajustes e saldo final por produto (base do Bloco H).',
      'Feche a competência somente com pendências zeradas — a régo A08 bloqueia fechamento com documentos PENDENTE ou AGUARDANDO_DE_PARA.',
    ],
    dicas: [
      'Inventário Negativo (aba própria) soma TODAS as entradas e saídas por produto: saldo = entradas − saídas, podendo ser negativo.',
      'O Bloco H do SPED sai do relatório de inventário do mês; o fechamento com régo A09 exige situação cadastral regular da empresa.',
      'Uma contagem física só vale para a competência selecionada — troque a competência antes de lançar.',
    ],
  },
  {
    id: 'bloco-k',
    titulo: 'Bloco K',
    rota: '/bloco-k',
    grupo: 'Operacional',
    paraQueServe:
      'Geração e conferência do Bloco K (EFD-ICMS/IPI): controle de produção e estoque, com registros K100, K200 e demais, e a régo A12 que confere o Bloco H contra o Bloco K.',
    passos: [
      'Selecione a competência e confira o período informado no K100 (data inicial e final).',
      'Revise os saldos K200 por produto na data de corte — vêm do Inventário/Kardex da empresa ativa.',
      'Gere/visualize os registros e compare com o Bloco H: a régo A12 aponta divergência de totalização física entre os dois blocos.',
      'Exporte o arquivo para o SPED TXT (aba SPED) quando o Bloco K estiver sem divergências.',
    ],
    dicas: [
      'O json2sped/spedGenerator já monta os Blocos 0, H, K e C sozinhos a partir dos dados processados — não preencha nada à mão.',
      'Régo A12 (erro): totalização física no Bloco H diverge das quantidades do K200 na data de corte — recalcule o Inventário antes de exportar.',
    ],
  },
  {
    id: 'sped',
    titulo: 'SPED TXT',
    rota: '/sped',
    grupo: 'Operacional',
    paraQueServe:
      'Gerar o arquivo final SPED (EFD-ICMS/IPI) em TXT com todos os blocos, a partir dos dados processados da empresa ativa na competência.',
    passos: [
      'Selecione a empresa ativa e a competência.',
      'Confira o resumo dos blocos gerados (0, C, H, K e 9) e as totaisizações do Bloco 9.',
      'Clique em "Gerar SPED TXT" para baixar o arquivo — notas PROCESSADAS viram C100 COD_SIT 00 com C170; CANCELADAS viram C100 COD_SIT 02 sem C170.',
      'Envie o arquivo ao seu contador ou ao ambiente SPED da Receita/SEFAZ.',
    ],
    dicas: [
      'Régo A12: confira os totais do Bloco H contra o K200 antes de entregar o arquivo.',
      'Notas com status diferente de PROCESSADO/CANCELADO ficam fora do arquivo por decisão de escrituração.',
      'O Bloco 9 e o C990 recalculam sozinhos no gerador — nunca edite o TXT à mão.',
    ],
  },
]
