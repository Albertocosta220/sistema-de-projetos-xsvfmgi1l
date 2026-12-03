import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { AGENTE_SLUG, enviarMensagemAssistente } from '@/lib/assistenteChat'
import {
  agora,
  cnMensagem,
  lerHistorico,
  limparHistorico,
  novoId,
  rotuloHora,
  salvarHistorico,
  type MensagemChat,
} from '@/lib/assistenteHistorico'

/**
 * Motor do chat do Assistente SIGEF, REUSADO pela tela /assistente e pelo
 * painel flutuante: mesmo endpoint (POST /backend/v1/assistente/chat, agente
 * nativo 'assistente-sigef'), mesmo histórico por usuário e o MESMO
 * conversationId — abrir o painel continua a conversa da tela.
 * Erros vêm como bolha no chat (nunca tela branca).
 */
export function useChatAssistente() {
  const { usuarioAtual, sessao } = useAuth()

  const usuarioId = usuarioAtual?.id ?? sessao?.usuarioId ?? 'anonimo'
  const nomeUsuario = usuarioAtual?.nome ?? sessao?.nome ?? 'usuário'

  const [mensagens, setMensagens] = useState<MensagemChat[]>(() => lerHistorico(usuarioId))
  const [enviando, setEnviando] = useState(false)
  const conversationIdRef = useRef<string | null>(null)

  // Trocou de usuário (login/logout): recarrega o histórico do usuário corrente.
  useEffect(() => {
    setMensagens(lerHistorico(usuarioId))
    conversationIdRef.current = null
  }, [usuarioId])

  // Persiste a cada mudança (mesma chave da tela /assistente).
  useEffect(() => {
    salvarHistorico(usuarioId, mensagens)
  }, [mensagens, usuarioId])

  const podeEnviar = enviando === false

  const enviar = async (texto: string) => {
    const pergunta = texto.trim()
    if (!pergunta || enviando) return
    if (!sessao?.usuarioId) {
      toast.error('Faça login para usar o assistente')
      return
    }

    const msgUsuario: MensagemChat = {
      id: novoId(),
      papel: 'usuario',
      texto: pergunta,
      quando: agora(),
    }
    setMensagens((prev) => [...prev, msgUsuario])
    setEnviando(true)

    // Bolha provisória do assistente, atualizada com o stream.
    const idProvisorio = novoId()
    setMensagens((prev) => [
      ...prev,
      { id: idProvisorio, papel: 'agente', texto: '', quando: agora() },
    ])

    try {
      const resultado = await enviarMensagemAssistente({
        texto: pergunta,
        usuarioId: sessao.usuarioId,
        conversationId: conversationIdRef.current,
        onParcial: (acumulado) => {
          setMensagens((prev) =>
            prev.map((m) => (m.id === idProvisorio ? { ...m, texto: acumulado } : m)),
          )
        },
      })

      conversationIdRef.current = resultado.conversationId

      const textoFinal = resultado.texto.trim()
      setMensagens((prev) =>
        prev.map((m) =>
          m.id === idProvisorio
            ? {
                ...m,
                id: novoId(),
                texto: textoFinal || '(o assistente não retornou texto — tente reenviar)',
              }
            : m,
        ),
      )
    } catch (e: unknown) {
      const detalhe = e instanceof Error ? e.message : String(e)
      const amigavel = `Não consegui responder agora. ${detalhe || 'Verifique sua conexão e tente reenviar.'}`
      setMensagens((prev) => prev.filter((m) => m.id !== idProvisorio))
      setMensagens((prev) => [
        ...prev,
        { id: novoId(), papel: 'agente', texto: amigavel, quando: agora(), erro: true },
      ])
      toast.error('Falha no assistente', { description: detalhe })
    } finally {
      setEnviando(false)
    }
  }

  const limpar = () => {
    setMensagens([])
    conversationIdRef.current = null
    limparHistorico(usuarioId)
  }

  return {
    AGENTE_SLUG,
    usuarioId,
    nomeUsuario,
    mensagens,
    enviando,
    podeEnviar,
    enviar,
    limpar,
    rotuloHora,
    cnMensagem,
  }
}

/** Rola o log para a última mensagem quando a lista muda. */
export function useFimDoChat(deps: unknown[]) {
  const fimRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    fimRef.current?.scrollIntoView({ block: 'end' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return fimRef
}

export type { MensagemChat }
