import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { SigefProvider } from '@/context/SigefContext'
import Layout from '@/components/Layout'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import LoginPage from '@/pages/LoginPage'
import PainelPage from '@/pages/PainelPage'
import ImportarPage from '@/pages/ImportarPage'
import ProdutosPage from '@/pages/ProdutosPage'
import KardexPage from '@/pages/KardexPage'
import InventarioPage from '@/pages/InventarioPage'
import InventarioNegativoPage from '@/pages/InventarioNegativoPage'
import AjustesPage from '@/pages/AjustesPage'
import DemonstrativoSaldoPage from '@/pages/DemonstrativoSaldoPage'
import BlocoKPage from '@/pages/BlocoKPage'
import SpedPage from '@/pages/SpedPage'
import AuditoriaPage from '@/pages/AuditoriaPage'
import FornecedoresPage from '@/pages/FornecedoresPage'
import RegrasCfopPage from '@/pages/RegrasCfopPage'
import EmpresasSefazPage from '@/pages/EmpresasSefazPage'
import ReformaTributariaPage from '@/pages/ReformaTributariaPage'
import AssistenteIaPage from '@/pages/AssistenteIaPage'
import BackupPage from '@/pages/BackupPage'
import CertificadoPage from '@/pages/CertificadoPage'
import ManuaisPage from '@/pages/ManuaisPage'
import ManualPage from '@/pages/ManualPage'
import VerificacaoLupoPage from '@/pages/VerificacaoLupoPage'
import ConfiguracoesPage from '@/pages/ConfiguracoesPage'
import UsuariosPage from '@/pages/UsuariosPage'
import PerfisPage from '@/pages/PerfisPage'
import AparenciaPage from '@/pages/AparenciaPage'
import NovidadesPage from '@/pages/NovidadesPage'
import GateAssistenteFlutuante from '@/components/GateAssistenteFlutuante'
import type { ReactNode } from 'react'
import { TELA_POR_ROTA } from '@/types/usuario'
import { normalizarCaminho } from '@/lib/rotas'
import { aplicarAparenciaSemSalvar, carregarAparencia } from '@/services/aparenciaCore'

/**
 * Rota protegida por tela: exige sessão ativa E permissão da tela no perfil
 * do usuário logado. Sem permissão mostra bloqueio (não crash).
 */
function RotaProtegida({ children }: { children: ReactNode }) {
  // A sessão (não o usuarioAtual) é o gate de autenticação: usuarioAtual é a
  // interseção sessão × lista de usuários e fica null enquanto o espelho
  // local está vazio (F5 com hidratação do PocketBase pendente/indisponível),
  // o que expulsava usuários logados de volta ao /login. A sessão é validada
  // no boot; temPermissao já resolve o perfil pelo perfilId da sessão.
  const { pronto, sessao, temPermissao } = useAuth()
  const location = useLocation()

  if (!pronto) return null

  if (!sessao) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  // A permissão é sempre resolvida pela ROTA atual via TELA_POR_ROTA (mapa rota → tela),
  // nunca pela chave passada solta — telas sem chave mapeada ficam livres.
  const telaInfo = TELA_POR_ROTA[location.pathname]
  if (telaInfo && !temPermissao(telaInfo.key)) {
    return <TelaBloqueada titulo={telaInfo.label} />
  }

  return <>{children}</>
}

function TelaBloqueada({ titulo }: { titulo: string }) {
  return (
    <div className="sig-page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Acesso restrito</p>
          <h1 className="text-xl font-bold text-[var(--petroleo)]">{titulo}</h1>
        </div>
      </div>
      <div className="card-s p-8 text-center">
        <p className="text-sm text-[var(--sig-muted)] max-w-md mx-auto">
          Seu perfil de acesso não tem permissão para abrir esta tela. Solicite ao administrador do
          sistema a liberação em <strong>Sistema → Perfis de acesso</strong>.
        </p>
      </div>
    </div>
  )
}

const ROTAS: { path: string; element: ReactNode }[] = [
  { path: '/', element: <PainelPage /> },
  { path: '/importar', element: <ImportarPage /> },
  { path: '/kardex', element: <KardexPage /> },
  { path: '/inventario', element: <InventarioPage /> },
  { path: '/inventario-negativo', element: <InventarioNegativoPage /> },
  { path: '/ajustes', element: <AjustesPage /> },
  // Demonstrativo aditivo (proposta de nova regra de saldo negativo) — sem
  // entrada em TELA_POR_ROTA: exige apenas sessão, não muda a matriz de
  // permissões nem o menu lateral.
  { path: '/demonstrativo-saldo', element: <DemonstrativoSaldoPage /> },
  { path: '/bloco-k', element: <BlocoKPage /> },
  { path: '/sped', element: <SpedPage /> },
  { path: '/produtos', element: <ProdutosPage /> },
  { path: '/fornecedores', element: <FornecedoresPage /> },
  { path: '/regras-cfop', element: <RegrasCfopPage /> },
  { path: '/empresas', element: <EmpresasSefazPage /> },
  { path: '/auditoria', element: <AuditoriaPage /> },
  { path: '/reforma', element: <ReformaTributariaPage /> },
  { path: '/assistente', element: <AssistenteIaPage /> },
  { path: '/novidades', element: <NovidadesPage /> },
  { path: '/backup', element: <BackupPage /> },
  { path: '/certificado', element: <CertificadoPage /> },
  { path: '/manuais', element: <ManuaisPage /> },
  { path: '/manual', element: <ManualPage /> },
  { path: '/verificacao', element: <VerificacaoLupoPage /> },
  { path: '/configuracoes', element: <ConfiguracoesPage /> },
  { path: '/usuarios', element: <UsuariosPage /> },
  { path: '/perfis', element: <PerfisPage /> },
  { path: '/aparencia', element: <AparenciaPage /> },
]

const TELA_POR_ROTA_ROTULO: Record<string, string> = Object.fromEntries(
  Object.entries(TELA_POR_ROTA).map(([rota, tela]) => [rota, tela.label]),
)

/**
 * /login FORA do SigefProvider (causa raiz histórica do ErrorBoundary no
 * login): qualquer exceção durante o boot do provider de dados fiscais —
 * store corrompida, migração que falhe, lista ausente — derrubava a árvore
 * inteira, inclusive a tela de login aninhada dentro dela. Agora o login
 * monta apenas com o AuthProvider (boot próprio try/catch/finally) e o
 * sistema de dados só existe nas rotas autenticadas.
 */
function RotasPorSessao() {
  const location = useLocation()

  // Barra final (/login/) também é a tela de login; sem isso caía no bloco
  // autenticado e virava NotFound.
  if (normalizarCaminho(location.pathname) === '/login') {
    return (
      <ErrorBoundary rotulo="da tela Login">
        <LoginPage />
      </ErrorBoundary>
    )
  }

  return (
    <ErrorBoundary rotulo="do sistema de dados" modoSeguro>
      <SigefProvider>
        <Routes>
          <Route element={<Layout />}>
            {ROTAS.map(({ path, element }) => (
              <Route
                key={path}
                path={path}
                element={
                  <ErrorBoundary rotulo={`da tela ${TELA_POR_ROTA_ROTULO[path] ?? path}`}>
                    <RotaProtegida>{element}</RotaProtegida>
                  </ErrorBoundary>
                }
              />
            ))}
          </Route>
          {/* /login é tratado ANTES deste bloco (RotasPorSessao) — uma rota
              Navigate para "/" aqui virava redirect em loop: logado, /login
              voltava ao Painel; sem sessão, o guard devolvia ao /login. */}
          {/* Coringa: qualquer caminho não registrado leva à raiz ("/"), que
              resolve os dois estados — sem sessão, o RotaProtegida manda ao
              /login; com sessão, abre o Painel. Nunca existe tela
              "página não encontrada": o sintoma que o usuário caía no coringa
              (currentRoute: "*" → NotFound) é eliminado na origem. A query
              string (?v=...) da URL original não chega ao Navigate, mas "/"
              ignora query em qualquer caso. PRECISA ficar DENTRO de <Routes>:
              um <Route> fora dele derruba a árvore com "A <Route> is only
              ever to be used as the child of <Routes> element". */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        {/* Coringa: qualquer caminho não registrado leva à raiz ("/"), que
            resolve os dois estados — sem sessão, o RotaProtegida manda ao
            /login; com sessão, abre o Painel. Nunca existe tela
            "página não encontrada": o sintoma que o usuário caía no coringa
            (currentRoute: "*" → NotFound) é eliminado na origem. A query
            string (?v=...) da URL original não chega ao Navigate, mas "/"
            ignora query em qualquer caso. */}
        <Route path="*" element={<Navigate to="/" replace />} />
        {/* Botão flutuante do Assistente SIGEF: dentro do bloco autenticado
            (RotasPorSessao), fora do Layout — visível em TODAS as telas
            logadas, nunca no /login (que sai antes deste bloco). O gate usa
            SESSÃO (não usuarioAtual, que fica null no F5 com espelho vazio). */}
        <GateAssistenteFlutuante />
      </SigefProvider>
    </ErrorBoundary>
  )
}

const App = () => {
  // Restaura a aparência salva (tema, fonte, densidade, largura, extensão)
  // antes da primeira renderização, para não haver flash do tema padrão.
  aplicarAparenciaSemSalvar(carregarAparencia())

  return (
    <BrowserRouter>
      <ErrorBoundary rotulo="do sistema">
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner position="bottom-right" richColors />
            <RotasPorSessao />
          </TooltipProvider>
        </AuthProvider>
      </ErrorBoundary>
    </BrowserRouter>
  )
}

export default App
