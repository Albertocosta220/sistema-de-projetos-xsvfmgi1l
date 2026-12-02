import { TELAS } from '@/types/usuario'

/**
 * Caminhos registrados no roteador (App.tsx). Qualquer redirect automático
 * deve apontar apenas para um destes; o NotFound nunca é destino de redirect.
 */
export const ROTAS_REGISTRADAS: string[] = [
  '/login',
  '/aparencia',
  '/demonstrativo-saldo',
  ...TELAS.map((t) => t.rota),
]

/**
 * Normaliza o pathname: remove query/hash e barras finais (`/login/` vira
 * `/login`), e caminho vazio vira `/`.
 */
export function normalizarCaminho(caminho: string | null | undefined): string {
  const semQuery = (caminho ?? '/').split('?')[0].split('#')[0]
  const limpo = semQuery.replace(/\/+$/, '')
  return limpo === '' ? '/' : limpo
}

/** Verdadeiro se o caminho corresponde a uma rota registrada. */
export function rotaRegistrada(caminho: string | null | undefined): boolean {
  return ROTAS_REGISTRADAS.includes(normalizarCaminho(caminho))
}
