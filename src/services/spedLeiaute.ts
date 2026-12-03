// Leiaute EFD-ICMS/IPI (Guia Prático) para o visualizador registro a registro.
// Cada campo com código, nome, posição (1-based, inclusiva, contando as barras)
// e tipo C (alfanumérico), N (numérico) ou D (data AAAAMMDD).

export interface CampoLeiaute {
  cod: string
  nome: string
  ini: number
  fim: number
  tipo: 'C' | 'N' | 'D'
}

export interface CampoVisualizado extends CampoLeiaute {
  valor: string
}

export interface RegistroSped {
  registro: string
  numeroLinha: number
  linha: string
  campos: CampoVisualizado[]
}

type DefCampo = [cod: string, nome: string, tam: number, tipo: 'C' | 'N' | 'D']

// Constrói as posições a partir dos tamanhos: começa na coluna 1 (a barra
// inicial de abertura conta como caractere 1) e alterna campo/barra.
function leiaute(campos: DefCampo[]): CampoLeiaute[] {
  const lista: CampoLeiaute[] = []
  let pos = 1 // a barra inicial "|"
  for (const [cod, nome, tam, tipo] of campos) {
    const ini = pos + 1
    const fim = ini + tam - 1
    lista.push({ cod, nome, ini, fim, tipo })
    pos = fim + 1 // a barra separadora
  }
  return lista
}

const L_0000 = leiaute([
  ['REG', 'Código do registro', 4, 'C'],
  ['COD_VER', 'Código da versão do leiaute', 2, 'C'],
  ['COD_FIN', 'Código da finalidade do arquivo', 2, 'C'],
  ['DT_INI', 'Data inicial das informações', 8, 'D'],
  ['DT_FIN', 'Data final das informações', 8, 'D'],
  ['NOME', 'Nome empresarial da entidade', 80, 'C'],
  ['CNPJ', 'Número de inscrição da entidade', 14, 'N'],
  ['CPF', 'CPF da pessoa física', 11, 'N'],
  ['UF', 'Sigla da unidade da federação', 2, 'C'],
  ['IE', 'Inscrição estadual', 21, 'C'],
  ['COD_MUN', 'Código do município (IBGE)', 8, 'N'],
  ['IM', 'Inscrição municipal', 20, 'C'],
  ['SUFRAMA', 'Inscrição na SUFRAMA', 10, 'C'],
  ['IND_PERFIL', 'Perfil de apresentação do arquivo', 1, 'C'],
  ['IND_ATIV', 'Indicador de tipo de atividade', 1, 'C'],
])

const L_0200 = leiaute([
  ['REG', 'Código do registro', 4, 'C'],
  ['COD_ITEM', 'Código do item', 60, 'C'],
  ['DESCR_ITEM', 'Descrição do item', 130, 'C'],
  ['COD_BARRA', 'Representação alfanumérica do código de barra', 19, 'C'],
  ['COD_ANT_ITEM', 'Código anterior do item', 40, 'C'],
  ['UNID_INV', 'Unidade de medida de inventariamento', 3, 'C'],
  ['TIPO_ITEM', 'Tipo do item (00 mercadoria … 09 outro)', 2, 'N'],
  ['COD_NCM', 'Código da NCM', 8, 'C'],
  ['EX_IPI', 'Exceção da TIPI', 4, 'C'],
  ['COD_GEN', 'Código do gênero do item', 3, 'N'],
  ['COD_LST', 'Código da lista TEC', 6, 'N'],
  ['ALIQ_ICMS', 'Alíquota do ICMS', 5, 'N'],
  ['CEST', 'Código CEST', 7, 'C'],
])

const L_0150 = leiaute([
  ['REG', 'Código do registro', 4, 'C'],
  ['COD_PART', 'Código de identificação do participante', 20, 'C'],
  ['NOME', 'Nome do participante', 100, 'C'],
  ['COD_PAIS', 'Código do país', 5, 'C'],
  ['CNPJ', 'CNPJ do participante', 14, 'N'],
  ['CPF', 'CPF do participante', 11, 'N'],
  ['IE', 'Inscrição estadual', 21, 'C'],
  ['COD_MUN', 'Código do município (IBGE)', 8, 'N'],
  ['SUFRAMA', 'Inscrição na SUFRAMA', 10, 'C'],
  ['END', 'Logradouro e endereço', 100, 'C'],
  ['NUM', 'Número do endereço', 10, 'C'],
  ['COMPL', 'Dados complementares do endereço', 60, 'C'],
  ['BAIRRO', 'Bairro', 90, 'C'],
])

const L_C100 = leiaute([
  ['REG', 'Código do registro', 4, 'C'],
  ['IND_OPER', 'Indicador de operação (0 entrada, 1 saída)', 1, 'C'],
  ['IND_EMIT', 'Indicador do emitente (0 próprio, 1 terceiros)', 1, 'C'],
  ['COD_PART', 'Código do participante', 20, 'C'],
  ['COD_MOD', 'Código do modelo do documento', 2, 'C'],
  ['COD_SIT', 'Código da situação (00 regular, 02 cancelada)', 2, 'N'],
  ['SER', 'Série do documento fiscal', 4, 'C'],
  ['NUM_DOC', 'Número do documento fiscal', 10, 'N'],
  ['CHV_NFE', 'Chave da NF-e', 44, 'C'],
  ['DT_DOC', 'Data da emissão', 8, 'D'],
  ['DT_E_S', 'Data da entrada/saída', 8, 'D'],
  ['VL_DOC', 'Valor total do documento fiscal', 14, 'N'],
  ['IND_PGTO', 'Indicador de forma de pagamento', 1, 'C'],
  ['VL_DESC', 'Valor total do desconto', 14, 'N'],
  ['VL_ABAT_NT', 'Valor total das abatimentos não tributados', 14, 'N'],
  ['VL_MERC', 'Valor total das mercadorias', 14, 'N'],
  ['IND_FRT', 'Indicador do tipo do frete', 1, 'C'],
  ['VL_FRT', 'Valor do frete', 14, 'N'],
  ['VL_SEG', 'Valor do seguro', 14, 'N'],
  ['VL_OUT_DA', 'Valor de outras despesas acessórias', 14, 'N'],
  ['VL_BC_ICMS', 'Valor da base de cálculo do ICMS', 14, 'N'],
  ['VL_ICMS', 'Valor do ICMS', 14, 'N'],
  ['VL_BC_ICMS_ST', 'Valor da base de cálculo do ICMS-ST', 14, 'N'],
  ['VL_ICMS_ST', 'Valor do ICMS-ST', 14, 'N'],
  ['VL_IPI', 'Valor do IPI', 14, 'N'],
  ['VL_PIS', 'Valor do PIS', 14, 'N'],
  ['VL_COFINS', 'Valor da COFINS', 14, 'N'],
])

const L_C170 = leiaute([
  ['REG', 'Código do registro', 4, 'C'],
  ['NUM_ITEM', 'Número sequencial do item', 3, 'N'],
  ['COD_ITEM', 'Código do item', 60, 'C'],
  ['DESCR_COMPL', 'Descrição complementar do item', 160, 'C'],
  ['QTD', 'Quantidade do item', 14, 'N'],
  ['UNID', 'Unidade do item', 14, 'C'],
  ['VL_UNIT', 'Valor unitário do item', 14, 'N'],
  ['VL_ITEM', 'Valor total do item', 14, 'N'],
  ['IND_DESC', 'Indicador do tipo do desconto', 1, 'C'],
  ['VL_DESC', 'Valor do desconto', 14, 'N'],
  ['IND_MOV', 'Movimentação física do item', 1, 'C'],
  ['CST_ICMS', 'CST do ICMS', 3, 'N'],
  ['CFOP', 'Código fiscal de operação', 4, 'N'],
  ['COD_NAT', 'Código da natureza da operação', 7, 'C'],
  ['VL_BC_ICMS', 'Base de cálculo do ICMS', 14, 'N'],
  ['ALIQ_ICMS', 'Alíquota do ICMS', 7, 'N'],
  ['VL_ICMS', 'Valor do ICMS', 14, 'N'],
  ['VL_BC_ICMS_ST', 'Base de cálculo do ICMS-ST', 14, 'N'],
  ['ALIQ_ST', 'Alíquota do ICMS-ST', 7, 'N'],
  ['VL_ICMS_ST', 'Valor do ICMS-ST', 14, 'N'],
  ['IND_APUR', 'Indicador de período de apuração do IPI', 1, 'C'],
  ['CST_IPI', 'CST do IPI', 3, 'N'],
  ['COD_ENQ', 'Código de enquadramento do IPI', 4, 'C'],
  ['VL_BC_IPI', 'Base de cálculo do IPI', 14, 'N'],
  ['ALIQ_IPI', 'Alíquota do IPI', 7, 'N'],
  ['VL_IPI', 'Valor do IPI', 14, 'N'],
  ['CST_PIS', 'CST do PIS', 3, 'N'],
  ['VL_BC_PIS', 'Base de cálculo do PIS', 14, 'N'],
  ['ALIQ_PIS_PERC', 'Alíquota do PIS (percentual)', 7, 'N'],
  ['QUANT_BC_PIS', 'Quantidade base de cálculo do PIS', 14, 'N'],
  ['ALIQ_PIS_R', 'Alíquota do PIS (reais)', 7, 'N'],
  ['VL_PIS', 'Valor do PIS', 14, 'N'],
  ['CST_COFINS', 'CST da COFINS', 3, 'N'],
  ['VL_BC_COFINS', 'Base de cálculo da COFINS', 14, 'N'],
  ['ALIQ_COFINS_P', 'Alíquota da COFINS (percentual)', 7, 'N'],
  ['QUANT_BC_COF', 'Quantidade base de cálculo da COFINS', 14, 'N'],
  ['ALIQ_COFINS_R', 'Alíquota da COFINS (reais)', 7, 'N'],
  ['VL_COFINS', 'Valor da COFINS', 14, 'N'],
  ['COD_CTA', 'Código da conta analítica', 20, 'C'],
])

const L_H005 = leiaute([
  ['REG', 'Código do registro', 4, 'C'],
  ['DT_INV', 'Data do inventário', 8, 'D'],
  ['VL_INV', 'Valor total do estoque', 14, 'N'],
  ['MOT_INV', 'Motivo do inventário', 2, 'C'],
])

const L_H010 = leiaute([
  ['REG', 'Código do registro', 4, 'C'],
  ['COD_ITEM', 'Código do item', 60, 'C'],
  ['UNID', 'Unidade do item', 3, 'C'],
  ['QTD', 'Quantidade inventariada', 14, 'N'],
  ['VL_UNIT', 'Valor unitário do item', 14, 'N'],
  ['VL_ITEM', 'Valor do item', 14, 'N'],
  ['IND_PROP', 'Indicador de propriedade (0 próprio, 1 em posse)', 1, 'C'],
  ['COD_PART', 'Código do participante (posse de terceiros)', 20, 'C'],
  ['TXT_COMPL', 'Descrição complementar', 100, 'C'],
  ['COD_CTA', 'Código da conta analítica', 20, 'C'],
  ['VL_ITEM_IR', 'Valor do item para IRPJ', 14, 'N'],
])

const L_K100 = leiaute([
  ['REG', 'Código do registro', 4, 'C'],
  ['DT_INI', 'Data inicial do período', 8, 'D'],
  ['DT_FIN', 'Data final do período', 8, 'D'],
])

const L_K200 = leiaute([
  ['REG', 'Código do registro', 4, 'C'],
  ['DT_EST', 'Data do estoque final', 8, 'D'],
  ['COD_ITEM', 'Código do item', 60, 'C'],
  ['QTD', 'Quantidade escriturada', 14, 'N'],
  ['IND_EST', 'Indicador de propriedade (0 próprio)', 1, 'C'],
  ['COD_PART', 'Código do participante (posse de terceiros)', 20, 'C'],
  ['TXT_COMPL', 'Descrição complementar', 100, 'C'],
])

const L_9900 = leiaute([
  ['REG', 'Código do registro', 4, 'C'],
  ['REG_BLC', 'Referência ao registro do bloco', 4, 'C'],
  ['QTD_REG_BLC', 'Quantidade de registros do bloco', 12, 'N'],
])

const LEIAUTE: Record<string, CampoLeiaute[]> = {
  '0000': L_0000,
  '0150': L_0150,
  '0200': L_0200,
  C100: L_C100,
  C170: L_C170,
  H005: L_H005,
  H010: L_H010,
  K100: L_K100,
  K200: L_K200,
  '9900': L_9900,
}

// Campos de resumo usados na linha da lista do visualizador (por tipo).
const CAMPOS_RESUMO: Record<string, string[]> = {
  '0000': ['COD_VER', 'NOME', 'DT_INI', 'DT_FIN'],
  '0150': ['COD_PART', 'NOME', 'CNPJ'],
  '0200': ['COD_ITEM', 'DESCR_ITEM', 'UNID_INV', 'COD_NCM'],
  C100: ['IND_OPER', 'NUM_DOC', 'SER', 'DT_DOC', 'VL_DOC'],
  C170: ['NUM_ITEM', 'COD_ITEM', 'DESCR_COMPL', 'QTD', 'VL_ITEM', 'CFOP'],
  H005: ['DT_INV', 'VL_INV', 'MOT_INV'],
  H010: ['COD_ITEM', 'QTD', 'VL_UNIT', 'VL_ITEM'],
  K100: ['DT_INI', 'DT_FIN'],
  K200: ['DT_EST', 'COD_ITEM', 'QTD'],
  '9900': ['REG_BLC', 'QTD_REG_BLC'],
}

/**
 * Analisa o TXT do SPED gerado pelo aplicativo e devolve os registros com os
 * campos nomeados conforme o leiaute. Registros sem leiaute catalogado caem no
 * fallback "Campo N" (a leitura por segmentos continua correta, porque o
 * arquivo usa sempre o formato |REG|campo1|campo2|...).
 */
export function analisarArquivoSped(txt: string): RegistroSped[] {
  return txt
    .split(/\r?\n/)
    .map((linha) => linha.trim())
    .filter((linha) => linha.startsWith('|') && linha.length > 1)
    .map((linha, idx) => {
      const numeroLinha = idx + 1
      const registro = (linha.split('|')[1] || '').trim().toUpperCase()
      const segmentos = linha.split('|').slice(2) // [0] '' / [1] REG
      const def = LEIAUTE[registro]
      const campos: CampoVisualizado[] = segmentos.map((valor, i) => {
        if (def && def[i]) {
          return { ...def[i], valor: valor ?? '' }
        }
        return {
          cod: `Campo ${i + 2}`,
          nome: `Campo ${i + 2} do registro ${registro}`,
          ini: 0,
          fim: 0,
          tipo: 'C',
          valor: valor ?? '',
        }
      })
      return { registro, numeroLinha, linha, campos }
    })
}

/** Linha de resumo (campos principais) para a lista do visualizador. */
export function resumoDoRegistro(reg: RegistroSped): string {
  const codigos = CAMPOS_RESUMO[reg.registro] || []
  const partes = codigos.map((cod) => {
    const campo = reg.campos.find((c) => c.cod === cod)
    if (!campo) return ''
    return campo.cod === 'VL_DOC' || campo.cod === 'VL_ITEM' || campo.cod === 'VL_INV'
      ? formatarDecimal(campo.valor, 2)
      : campo.valor
  })
  return partes.filter(Boolean).join(' · ')
}

export function formatarDecimal(valor: string, casas: number): string {
  const n = Number(valor.replace(',', '.'))
  if (!Number.isFinite(n)) return valor
  return n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
}
