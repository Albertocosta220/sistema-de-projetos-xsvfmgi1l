import { useState } from 'react'
import { PageHead, Pill } from '@/components/shell'
import ChatAssistente from '@/components/ChatAssistente'
import { useChatAssistente } from '@/lib/useChatAssistente'
import { AGENTE_SLUG } from '@/lib/assistenteChat'

/**
 * Chat com o agente nativo da Skip Cloud ("Assistente SIGEF", definido em
 * migração com o manual completo nas instruções). Tela cheia do chat; o MESMO
 * motor e histórico alimenta o botão flutuante em todas as telas logadas
 * (mesma conversa nos dois lugares). Erros aparecem como bolha no chat.
 */
export default function AssistenteIaPage() {
  const chat = useChatAssistente()
  const [, setToque] = useState(0)

  return (
    <div className="sig-page flex h-[calc(100dvh-140px)] flex-col">
      <PageHead
        titulo="Assistente IA"
        subtitulo="Assistente SIGEF — pergunte como usar qualquer aba do sistema. Também disponível no botão flutuante, em todas as telas."
        acoes={<Pill tone="t-accent">{AGENTE_SLUG}</Pill>}
      />

      <section
        aria-label="Conversa com o assistente"
        className="card-s mt-4 flex min-h-0 flex-1 flex-col p-0"
      >
        <ChatAssistente
          mensagens={chat.mensagens}
          enviando={chat.enviando}
          nomeUsuario={chat.nomeUsuario}
          onEnviar={chat.enviar}
          onLimpar={chat.limpar}
          onMensagensMudaram={() => setToque((t) => t + 1)}
        />
      </section>
    </div>
  )
}
