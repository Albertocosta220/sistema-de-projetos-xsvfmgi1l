import { useState } from 'react'
import ChatAssistente from '@/components/ChatAssistente'
import PainelAssistenteFlutuante from '@/components/PainelAssistenteFlutuante'
import { useChatAssistente } from '@/lib/useChatAssistente'

/**
 * Botão flutuante do Assistente SIGEF (canto inferior direito, todas as telas
 * logadas) + painel de chat sobreposto. Reusa o MESMO endpoint, histórico por
 * usuário e conversationId da tela /assistente — é a mesma conversa.
 * O estado do chat mora aqui; o botão é único por aplicação (montado no App
 * fora do Layout, para não duplicar dentro do conteúdo do menu).
 */
export default function AssistenteFlutuante() {
  const chat = useChatAssistente()
  const [aberto, setAberto] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-controls="painel-assistente-flutuante"
        aria-label={aberto ? 'Fechar assistente IA' : 'Abrir assistente IA'}
        title="Assistente IA"
        className="fixed bottom-4 right-4 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-lg shadow-[#2563EB]/40 hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3a8 8 0 0 1 8 8v4a4 4 0 0 1-4 4H8l-4 4V11a8 8 0 0 1 8-8Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="9" cy="11" r="1.2" fill="currentColor" />
          <circle cx="12" cy="11" r="1.2" fill="currentColor" />
          <circle cx="15" cy="11" r="1.2" fill="currentColor" />
        </svg>
      </button>

      <PainelAssistenteFlutuante
        aberto={aberto}
        onFechar={() => setAberto(false)}
        mensagens={chat.mensagens}
        enviando={chat.enviando}
        nomeUsuario={chat.nomeUsuario}
        onEnviar={chat.enviar}
        onLimpar={chat.limpar}
      />
    </>
  )
}
