import type { SecaoManual } from './tipos'

/**
 * Seções Fiscal e Sistema do manual (Auditoria, Empresas/SEFAZ, Fornecedores,
 * Regras CFOP, Ajustes, Aparência, Backup, Certificado, Usuários/Perfis).
 */
export const SECOES_FISCAL_SISTEMA: SecaoManual[] = [
  {
    id: 'auditoria',
    titulo: 'Auditoria (réguas A01–A13)',
    rota: '/auditoria',
    grupo: 'Fiscal',
    paraQueServe:
      'Painel de conformidade que roda as réguas de auditoria fiscal A01 a A13 sobre os dados da empresa ativa e lista as ocorrências por severidade.',
    passos: [
      'Abra a aba e escolha a competência — as réguas rodam sobre os documentos e movimentos da empresa ativa.',
      'Leia as ocorrências por severidade: BLOQUEANTE (impede fechamento), ERRO, AVISO e INFO.',
      'Para cada ocorrência, veja a régua responsável (código A01–A13), a descrição e a base legal.',
      'Corrija a causa na aba correspondente (de-para em Produtos, ajuste no Kardex, cancelamento no Importar) e reprocesse.',
      'Régo A01 (erro): chave de acesso em duplicidade — um XML repetido é descartado na entrada, mas confira o console se a ocorrência aparecer.',
      'Régo A02 (bloqueante): item sem de-para vinculado — resolva em Produtos.',
      'Régo A03 (bloqueante): saída bloqueada por saldo negativo — corrija pelo ciclo do Ajuste Automático no Kardex.',
      'Régo A04 (aviso): divergência de contagem no inventário físico — aprove ou corrija em Inventário.',
      'Régo A05 (aviso): cancelamento extemporâneo ou estorno de NF-e — reprocesse o Kardex cronológico.',
      'Régo A06 (erro): dedução indevida de tributos no custo de aquisição — confira ICMS/PIS/COFINS (e IBS/CBS na Reforma).',
      'Régo A07 (erro): fator de conversão de unidade suspeito ou nulo — confira uCom da NF-e contra a unidade de estoque.',
      'Régo A08 (bloqueante): fechamento de competência com pendências em aberto — zere PENDENTE/AGUARDANDO_DE_PARA antes de fechar.',
      'Régo A09 (bloqueante): inaptidão cadastral da empresa — regularize a situação em Empresas e SEFAZ.',
      'Régo A10 (aviso): quebra de sequência cronológica de movimentações — reprocesse o Kardex.',
      'Régo A11 (aviso): consumo indevido no Web Service SEFAZ DF-e (rejeição 656) — respeite o intervalo mínimo entre consultas.',
      'Régo A12 (erro): divergência entre totais dos Blocos H e K — recalcule o Inventário antes de gerar o SPED.',
      'Régo A13 (aviso): item importado por planilha com "SEM CORRESPONDÊNCIA" ou dados incompletos — revise o enquadramento em Produtos.',
    ],
    dicas: [
      'As réguas A01–A13 ficam definidas em src/data/regrasAuditoria.ts com base legal vigente e severidade padrão.',
      'Ocorrências BLOQUEANTES sempre pedem ação antes do fechamento de competência; AVISO e INFO são recomendções.',
      'Ao gravar um inventário ou ajuste, o Assistente IA reconhece o lançamento e explica o que ele faz (partida dobrada 3.3.9.01/3.3.9.02).',
    ],
  },
  {
    id: 'empresas-sefaz',
    titulo: 'Empresas e SEFAZ',
    rota: '/empresas',
    grupo: 'Fiscal',
    paraQueServe:
      'Cadastrar as empresas (multiempresa), manter dados cadastrais e situação junto à SEFAZ, e registrar ocorrências de cada alteração.',
    passos: [
      'Clique em "Nova empresa" e informe razão social, nome fantasia, CNPJ e endereço (UF pela lista UFS_BRASIL).',
      'Mantenha a situação cadastral atualizada — ATIVA, SUSPENSA, INAPTA ou BAIXADA; a régo A09 bloqueia operações com empresa irregular.',
      'Registre/edite o certificado A1 da empresa na aba Certificado (necessário para a consulta DF-e).',
      'Cada edição de empresa gera uma ocorrência (montarOcorrenciaEdicaoEmpresa) visível na Auditoria.',
      'A empresa ativa é escolhida no Painel; todas as telas usam os dados dela.',
    ],
    dicas: [
      'A lista de empresas é sincronizada na coleção `empresas` do banco compartilhado — visível a todos os usuários do endereço.',
      'Empresa derivada só entra na lista quando o id ainda não existe na coleção: a coleção tem prioridade, nada é apagado ou duplicado.',
      'Consulta DF-e (simulada) exige certificado ativo e registra o certificado usado na ocorrência.',
    ],
  },
  {
    id: 'fornecedores',
    titulo: 'Fornecedores',
    rota: '/fornecedores',
    grupo: 'Fiscal',
    paraQueServe:
      'Ver fornecedores que aparecem nas notas importadas, com resumo do vínculo automático de itens e pendências por produto.',
    passos: [
      'Selecione a competência e veja a lista de fornecedores extraídos das NF-e (participantes).',
      'Abra o resumo de vínculo automático para ver quantos pares (cProd fornecedor → produto) o sistema sugeriu e quantos foram aprovados.',
      'Abra as pendências de um produto para ver exatamente qual nota/código ficou sem vínculo e resolvê-lo em Produtos.',
    ],
    dicas: [
      'O vínculo automático usa pares únicos (cProd + CNPJ do fornecedor) coletados das notas — aprovar em lote resolve pendências A02 rapidamente.',
      'Fornecedores só aparecem depois da primeira nota importada com eles.',
    ],
  },
  {
    id: 'regras-cfop',
    titulo: 'Regras CFOP',
    rota: '/regras-cfop',
    grupo: 'Fiscal',
    paraQueServe:
      'Cadastrar regras de transformação de CFOP (de-para fiscal): cada regra mapeia um CFOP de origem para um de destino nas notas importadas.',
    passos: [
      'Clique em "Nova regra" e informe o CFOP de origem e o CFOP de destino.',
      'Salve: a regra é persistida como entidade própria (chave sigef-regras-cfop) e vale para as próximas importações.',
      'Regras antigas em DeParaVigente (cProd "CFOP-XXXX") são migradas automaticamente uma única vez — não é preciso recriar.',
      'Exclua regras que não valem mais; a exclusão não afeta notas já processadas.',
    ],
    dicas: [
      'As regras CFOP valem por CFOP, não por produto — para exceções por item, use o de-para em Produtos.',
      'O motor do Kardex busca a regra vigente via buscarDePara no momento do processamento do lote.',
    ],
  },
  {
    id: 'ajustes',
    titulo: 'Ajustes (inventário)',
    rota: '/ajustes',
    grupo: 'Sistema',
    paraQueServe:
      'Lançar ajustes de inventário com partida dobrada (débito 3.3.9.01 / crédito 3.3.9.02), ver o razonete em T e o demonstrativo da nova regra de saldo negativo.',
    passos: [
      'Normalmente você chega aqui pela flag do Kardex (prefill automático). Também é possível abrir /ajustes direto.',
      'Confira produto, competência e valor do ajuste (o débito vem pré-lançado na conta 3.3.9.01).',
      'Escolha a conta de crédito e grave — o sistema lança a partida dobrada e você volta ao Kardex na linha ajustada.',
      'Use o demonstrativo /demonstrativo-saldo para conferir a nova regra de saldo negativo em vigor antes de gravar.',
      'No razonete em T, veja os movimentos por conta: total débito, total crédito e saldo.',
    ],
    dicas: [
      'Ajuste estornado mantém o par original e lança o par invertido — o razonete fecha em zero, nada é apagado.',
      'Regra de saldo negativo EM VIGOR: saldo positivo anterior − negativos em sequência do dia = déficit a corrigir (CH-1040: 40 − 55 = 15).',
      'A antiga regra (soma dos mergulhos) fica só como referência no demonstrativo.',
    ],
  },
  {
    id: 'aparencia',
    titulo: 'Aparência',
    rota: '/aparencia',
    grupo: 'Sistema',
    paraQueServe:
      'Personalizar o visual do sistema: 12 temas de cores, tamanho da fonte (9–22px), densidade, largura e extensão vertical.',
    passos: [
      'Abra a aba e escolha um dos 12 temas — a paleta global muda na hora (ação #2563EB, pills #EFF6FF).',
      'Ajuste o tamanho da fonte entre 9 e 22px: a escala tipográfica --fs-* acompanha (corpo, títulos, KPIs, tabelas).',
      'Escolha a densidade (confortável/compacta) e a largura do conteúdo.',
      'Ajuste a extensão vertical (altura das seções) se o seu monitor for baixo ou muito largo.',
      'Clique em "Restaurar padrão" para voltar ao tema original (v0.0.46).',
    ],
    dicas: [
      'A aparência é salva por usuário neste navegador (chave sigef-aparencia) e aplicada antes da primeira pintura, sem flash de tema errado.',
      'Os temas mapeiam tokens legados (--accent, --sig-bg, --petroleo): telas antigas seguem o tema novo sem retrabalho.',
      'Modo escuro segue o tema escolhido e ajusta color-scheme para os controles nativos acompanharem.',
    ],
  },
  {
    id: 'backup',
    titulo: 'Backup',
    rota: '/backup',
    grupo: 'Sistema',
    paraQueServe:
      'Exportar/importar um snapshot dos dados das empresas e ver o histórico de backups registrados.',
    passos: [
      'Clique em "Exportar backup" para baixar um JSON com os dados da empresa ativa (ou de todas).',
      'Para restaurar, importe o JSON do backup — os dados atuais são sobrescritos pelos do arquivo.',
      'Cada exportação/importação fica registrada no histórico de backups com data e autor.',
    ],
    dicas: [
      'O banco é compartilhado (PocketBase): o backup é uma proteção local adicional, não substitui o banco.',
      'Faça backup antes de importar planilhas grandes ou restaurar dados antigos.',
    ],
  },
  {
    id: 'certificado',
    titulo: 'Certificado A1',
    rota: '/certificado',
    grupo: 'Sistema',
    paraQueServe:
      'Instalar o certificado digital A1 (PFX) usado na consulta de DF-e na SEFAZ (simulada) e nas operações que exigem assinatura.',
    passos: [
      'Tenha o arquivo .pfx e a senha em mãos.',
      'Clique em "Instalar certificado", escolha o .pfx, digite a senha e confirme.',
      'O certificado fica ativo: metadados + PFX em base64 no armazenamento local (chave sigef-certificado-a1).',
      'Para trocar, remova e instale outro; a consulta DF-e registra qual certificado foi usado.',
    ],
    dicas: [
      'A consulta DF-e (simulada) só roda com certificado ativo — sem ele, a régua/consulta falha.',
      'A senha do certificado fica separada (sigef-certificado-a1-senha) e nunca vai para o banco.',
    ],
  },
  {
    id: 'usuarios-perfis',
    titulo: 'Usuários e Perfis',
    rota: '/usuarios',
    grupo: 'Sistema',
    paraQueServe:
      'Gerenciar quem acessa o sistema e o que cada perfil pode abrir/ver: usuários (senha hash SHA-256) e perfis com permissões por tela.',
    passos: [
      'Em Usuários, cadastre novos usuários com nome, login e senha (hash SHA-256); sincronizados na coleção `usuarios` do banco.',
      'Em Perfis, edite as permissões por tela/perfil: marque as telas que o perfil pode abrir.',
      'O perfil Administrador (perfil-administrador) tem acesso total inalienável — garantirPerfisPadrao restaura as permissões dele sozinho.',
      'O guard de rotas resolve a permissão pela rota atual (TELA_POR_ROTA) — se o perfil não tem a tela, aparece bloqueio amigável.',
      'Manual e Assistente IA ficam liberados para qualquer perfil autenticado, sem permissão especial.',
    ],
    dicas: [
      'A sessão sobrevive ao F5: recarregar a página não desloga.',
      'Se um usuário esquecer a senha, redefina em Usuários (novo hash substitui o antigo).',
    ],
  },
  {
    id: 'configuracoes',
    titulo: 'Configurações',
    rota: '/configuracoes',
    grupo: 'Sistema',
    paraQueServe:
      'Parâmetros gerais do sistema: fator de cubagem, intervalo mínimo entre consultas SEFAZ (DF-e) e alerta de estoque mínimo.',
    passos: [
      'Ajuste o fator de cubagem usado no cálculo de volumes.',
      'Defina o intervalo SEFAZ mínimo (minutos) — evita a régo A11 (rejeição 656 por consumo indevido do web service).',
      'Ligue/desligue o alerta de estoque mínimo, que aparece no Painel e em Produtos.',
      'Salve: as configurações vão para a chave sigef-configuracoes e valem para todos os usuários do endereço.',
    ],
    dicas: [
      'O intervalo SEFAZ é a proteção contra consulta repetida sem incremento de NSU.',
      'Alerta de estoque mínimo é visual (aviso), nunca bloqueia lançamento.',
    ],
  },
  {
    id: 'saldonegativo',
    titulo: 'Regra de saldo negativo (em vigor)',
    grupo: 'Geral',
    paraQueServe:
      'Explicar, com exemplo numérico, como o sistema calcula o déficit de saldo negativo que vira flag clicável no Kardex e ajuste no Ajuste Automático.',
    passos: [
      'Dentro de um mesmo dia, o sistema toma o saldo positivo ANTERIOR ao primeiro movimento que zera ou negativa o dia.',
      'Subtrai TODOS os saldos negativos em sequência do dia (cada mergulho negativo é somado).',
      'O resultado é o saldo negativo a corrigir — o valor do ajuste sugerido.',
      'Exemplo CH-1040 em 01/10/2026: saldo positivo anterior 40; saldos negativos em sequência somam 55; déficit = 40 − 55 = 15.',
      'Corrija pelo ciclo do Ajuste Automático: flag no Kardex → débito pré-lançado → conta de crédito → gravar → volta ao Kardex.',
    ],
    dicas: [
      'A regra antiga (soma simples dos mergulhos) existe só como referência no demonstrativo /demonstrativo-saldo.',
      'Saldos negativos já corrigidos não geram flag nova — o ciclo termina quando não há mais flags.',
      'O núcleo do cálculo é calcularRegraNovaDia em ajusteInventarioService (CH-1040: 40−55=15).',
    ],
  },
  {
    id: 'assistente',
    titulo: 'Assistente IA',
    rota: '/assistente',
    grupo: 'Geral',
    paraQueServe:
      'Chat com o "Assistente SIGEF" (agente nativo da Skip Cloud, com memória): responde passo a passo de qualquer aba, com o manual completo como contexto.',
    passos: [
      'Abra a aba Assistente IA no menu lateral.',
      'Digite a pergunta, por exemplo: "como importo XMLs?", "como corrijo saldo negativo?" ou "o que é a régo A03?".',
      'O assistente responde com o passo a passo correto da aba correspondente, citando o manual.',
      'Ao gravar um inventário ou ajuste, conte ao assistente: ele reconhece o lançamento (partida dobrada 3.3.9.01/3.3.9.02) e explica o que ele faz.',
      'O histórico da conversa fica salvo por usuário e volta quando você reabre a aba.',
    ],
    dicas: [
      'O assistente conhece o manual inteiro (todas as abas e ferramentas) e mantém memória entre as mensagens.',
      'Se a resposta vier vazia ou com erro de rede, clique em "Reenviar" — a mensagem fica no campo para reenvio.',
    ],
  },
]
