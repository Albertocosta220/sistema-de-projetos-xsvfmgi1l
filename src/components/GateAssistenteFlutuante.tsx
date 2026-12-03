import AssistenteFlutuante from '@/components/AssistenteFlutuante'
import { useAuth } from '@/context/AuthContext'

/**
 * Gate de sessão do botão flutuante: monta o AssistenteFlutuante somente com
 * SESSÃO ativa (não usuarioAtual, que fica null no F5 com espelho local vazio
 * e derrubaria o botão de quem está logado). Montado DENTRO do bloco
 * autenticado do App (RotasPorSessao), então nunca aparece no /login.
 */
export default function GateAssistenteFlutuante() {
  const { sessao } = useAuth()
  if (!sessao) return null
  return <AssistenteFlutuante />
}
