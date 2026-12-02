import { useEffect, useMemo, useRef, useState } from 'react'
import { PageHead, Pill } from '@/components/shell'
import { useAuth } from '@/context/AuthContext'
import { toast } from '@/hooks/use-toast'
import { AGENTE_SLUG, enviarMensagemAssistente } from '@/lib/assistenteChat'

/**
 * Chat com o agente nativo da Skip Cloud ("Assistente SIGEF", definido em
 * migração com o manual completo nas instruções). A conversa é persistida no
 * servidor (conversa do agente) e o espelho local por usuário em localStorage
 * (recarregar mantém a conversa). Erros aparecem como bolha no chat — nunca
 * tela branca.
 */

interface MensagemChat {
  id: string
  papel: 'usuario' | 'agente'
  texto: string
  quando: string
  erro?: boolean
}

const CHAVE_HISTORICO = 'sigef-assistente-chat'

function novoId(): string {
  return `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function agora(): string {
  return new Date().toISOString()
}

function rotuloHora(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

const CHAVE_POR_USUARIO = (usuarioId: string) => `${CHAVE_HISTORICO}:${usuarioId}`

function lerHistorico(usuarioId: string): MensagemChat[] {
  try {
    const raw = localStorage.getItem(CHAVE_POR_USUARIO(usuarioId))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (m): m is MensagemChat =>
        typeof m === 'object' &&
        m !== null &&
        typeof (m as MensagemChat).id === 'string' &&
        typeof (m as MensagemChat).texto === 'string' &&
        ((m as MensagemChat).papel === 'usuario' || (m as MensagemChat).papel === 'agente'),
    )
  } catch {
    return []
  }
}

function salvarHistorico(usuarioId: string, mensagens: MensagemChat[]): void {
  try {
    localStorage.setItem(CHAVE_POR_USUARIO(usuarioId), JSON.stringify(mensagens.slice(-200)))
  } catch {
    // Cota cheia: o chat segue funcionando em memória, sem persistir.
  }
}

export default function AssistenteIaPage() {
  const { usuarioAtual, sessao } = useAuth()

  const usuarioId = usuarioAtual?.id ?? sessao?.usuarioId ?? 'anonimo'
  const nomeUsuario = usuarioAtual?.nome ?? sessao?.nome ?? 'usuário'

  const [mensagens, setMensagens] = useState<MensagemChat[]>(() => lerHistorico(usuarioId))
  const [rascunho, setRascunho] = useState('')
  const [enviando, setEnviando] = useState(false)
  const conversationIdRef = useRef<string | null>(null)

  const fimRef = useRef<HTMLDivElement | null>(null)

  // Trocou de usuário (login/logout): recarrega o histórico do usuário corrente.
  useEffect(() => {
    setMensagens(lerHistorico(usuarioId))
    conversationIdRef.current = null
  }, [usuarioId])

  // Persiste e rola para a última mensagem.
  useEffect(() => {
    salvarHistorico(usuarioId, mensagens)
    fimRef.current?.scrollIntoView({ block: 'end' })
  }, [mensagens, usuarioId])

  const podeEnviar = useMemo(() => rascunho.trim().length > 0 && !enviando, [rascunho, enviando])

  const enviar = async () => {
    const texto = rascunho.trim()
    if (!texto || enviando) return

    const msgUsuario: MensagemChat = { id: novoId(), papel: 'usuario', texto, quando: agora() }
    setMensagens((prev) => [...prev, msgUsuario])
    setRascunho('')
    setEnviando(true)

    // Bolha provisória do assistente, atualizada com o stream.
    const idProvisorio = novoId()
    setMensagens((prev) => [
      ...prev,
      { id: idProvisorio, papel: 'agente', texto: '', quando: agora() },
    ])

    try {
      const resultado = await enviarMensagemAssistente({
        texto,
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
        {
          id: novoId(),
          papel: 'agente',
          texto: amigavel,
          quando: agora(),
          erro: true,
        },
      ])
      toast({
        title: 'Falha no assistente',
        description: detalhe,
        variant: 'destructive',
      })
    } finally {
      setEnviando(false)
    }
  }

  const limpar = () => {
    setMensagens([])
    conversationIdRef.current = null
    try {
      localStorage.removeItem(CHAVE_POR_USUARIO(usuarioId))
    } catch {
      // ignora: sem persistência, o chat segue em memória
    }
  }

  const aoTeclar = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void enviar()
    }
  }

  return (
    <div className="sig-page flex h-[calc(100dvh-140px)] flex-col">
      <PageHead
        titulo="Assistente IA"
        subtitulo="Assistente SIGEF — pergunte como usar qualquer aba do sistema."
        acoes={<Pill tone="t-accent">{AGENTE_SLUG}</Pill>}
      />

      <section
        aria-label="Conversa com o assistente"
        className="card-s mt-4 flex min-h-0 flex-1 flex-col p-0"
      >
        {/* Lista de mensagens */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" role="log" aria-live="polite">
          {mensagens.length === 0 && (
            <div className="mx-auto max-w-lg rounded-xl bg-[#EFF6FF] p-4 text-sm text-[#1E3A8A]">
              <p className="font-semibold text-[#1D4ED8]">Olá! Sou o Assistente SIGEF.</p>
              <p className="mt-1">
                Pergunte, por exemplo: "como importo XMLs?", "como corrijo saldo negativo?" ou "o
                que é a régua A03?". Também explico lançamentos de inventário e ajustes que você
                gravar.
              </p>
            </div>
          )}

          {mensagens.map((m) => (
            <div
              key={m.id}
              className={cnMensagem(m.papel)}
              aria-label={m.papel === 'usuario' ? 'Sua mensagem' : 'Resposta do assistente'}
            >
              <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                {m.texto}
              </div>
              <div className="mt-1 text-[10px] opacity-70">
                {m.papel === 'usuario' ? nomeUsuario : 'Assistente SIGEF'} · {rotuloHora(m.quando)}
              </div>
            </div>
          ))}

          {enviando && (
            <div className="max-w-[85%] rounded-2xl bg-[#EFF6FF] px-4 py-2 text-sm text-[#1E3A8A]">
              Assistente SIGEF está escrevendo…
            </div>
          )}

          <div ref={fimRef} />
        </div>

        {/* Campo de envio */}
        <form
          className="flex items-end gap-2 border-t p-3"
          onSubmit={(e) => {
            e.preventDefault()
            void enviar()
          }}
        >
          <label htmlFor="msg-assistente" className="sr-only">
            Sua mensagem para o assistente
          </label>
          <textarea
            id="msg-assistente"
            value={rascunho}
            onChange={(e) => setRascunho(e.target.value)}
            onKeyDown={aoTeclar}
            rows={2}
            placeholder="Escreva sua pergunta… (Enter envia, Shift+Enter quebra linha)"
            className="min-h-[44px] w-full resize-none rounded-lg border border-[var(--sig-border)] bg-white px-3 py-2 text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/30"
          />
          <button
            type="submit"
            disabled={!podeEnviar}
            aria-busy={enviando}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {enviando ? 'Enviando…' : 'Enviar'}
          </button>
          <button
            type="button"
            onClick={limpar}
            className="inline-flex h-10 shrink-0 items-center rounded-lg border px-3 text-sm text-[var(--sig-muted)] hover:bg-[#EFF6FF]"
          >
            Limpar
          </button>
        </form>
      </section>
    </div>
  )
}

function cnMensagem(papel: 'usuario' | 'agente'): string {
  return papel === 'usuario'
    ? 'ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-[#2563EB] px-4 py-2 text-white'
    : 'mr-auto max-w-[85%] rounded-2xl rounded-bl-sm bg-[#EFF6FF] px-4 py-2 text-[#1E293B]'
}
