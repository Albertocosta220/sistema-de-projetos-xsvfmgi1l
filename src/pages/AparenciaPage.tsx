// Tela "Aparência" — personalização visual do SIGEF-ME
// 12 temas + fonte (13–22px), densidade, largura e extensão vertical,
// persistidos em localStorage ('sigef-aparencia') e aplicados como variáveis
// CSS definidas em main.css (sem CDN, sem rede).
import { useEffect, useState } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import { PageHead, CardS, Pill } from '@/components/shell'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import {
  LARGURAS,
  TEMAS,
  aplicarAparencia,
  carregarAparencia,
  normalizarAparencia,
  restaurarPadrao,
  type Aparencia,
  type Densidade,
  type TemaId,
} from '@/services/aparenciaService'
import { cn } from '@/lib/utils'

const NOMES_DENSIDADE: Record<Densidade, string> = {
  compacta: 'Compacta',
  confortavel: 'Confortável',
  espacosa: 'Espaçosa',
}

const DESCRICOES_TEMAS: Record<TemaId, string> = {
  noite: 'Fundo escuro grafite com ação em azul',
  claro: 'Padrão do sistema: fundo #F8FAFC e ação #2563EB',
  cyberpunk: 'Neon amarelo sobre fundo quase preto',
  dracula: 'Roxo profundo com acentos rosa e verde',
  luxury: 'Preto com dourado, contraste alto',
  esmeralda: 'Verde profundo com detalhes esmeralda',
  corporativo: 'Grafite neutro com azul institucional',
  nord: 'Azul acinzentado gelo do tema Nord',
  'por-do-sol': 'Laranja queimado sobre vinho escuro',
  floresta: 'Verde-musgo escuro com folha clara',
  retro: 'Bege de papel antigo com marrom sépia',
  synthwave: 'Magenta e ciano sobre azul-noite',
}

function OpcaoTema({
  tema,
  selecionado,
  onEscolher,
}: {
  tema: TemaId
  selecionado: boolean
  onEscolher: (t: TemaId) => void
}) {
  const cores = TEMAS[tema]
  return (
    <button
      type="button"
      onClick={() => onEscolher(tema)}
      aria-pressed={selecionado}
      className={cn(
        'group rounded-2xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sig-accent)]',
        selecionado
          ? 'border-[var(--sig-accent)] ring-2 ring-[var(--sig-accent)]/30'
          : 'border-[var(--sig-border)] hover:border-[var(--sig-accent)]/50',
      )}
    >
      <div className="flex items-center gap-2 mb-2">
        <span
          aria-hidden="true"
          className="size-6 rounded-full border shrink-0"
          style={{ background: cores.accent }}
        />
        <span
          aria-hidden="true"
          className="size-6 rounded-full border shrink-0"
          style={{ background: cores.fundo }}
        />
        {selecionado && (
          <Check aria-hidden="true" className="size-4 ml-auto text-[var(--sig-accent)]" />
        )}
      </div>
      <strong className="block text-[length:var(--fs-body)] capitalize">{tema}</strong>
      <span className="block text-[length:var(--fs-mini)] text-[var(--sig-muted)] leading-snug">
        {DESCRICOES_TEMAS[tema]}
      </span>
    </button>
  )
}

export default function AparenciaPage() {
  const [aparencia, setAparencia] = useState<Aparencia>(() => normalizarAparencia(null))

  useEffect(() => {
    setAparencia(carregarAparencia())
  }, [])

  const escolher = (parcial: Partial<Aparencia>) => {
    const nova = { ...aparencia, ...parcial }
    setAparencia(nova)
    aplicarAparencia(nova)
  }

  return (
    <div className="sig-page">
      <PageHead
        titulo="Aparência"
        subtitulo="Temas, fonte, densidade, largura e extensão vertical. As escolhas ficam salvas neste navegador (localStorage) e são restauradas ao reabrir o sistema."
        acoes={
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              restaurarPadrao()
              setAparencia(carregarAparencia())
            }}
          >
            <RotateCcw aria-hidden="true" className="size-4 mr-2" />
            Restaurar padrão
          </Button>
        }
      />

      <CardS
        titulo="Tema (12 opções)"
        sub="A paleta de ação do sistema segue o tema escolhido; o padrão é o Claro (#2563EB)."
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {(Object.keys(TEMAS) as TemaId[]).map((t) => (
            <OpcaoTema
              key={t}
              tema={t}
              selecionado={aparencia.tema === t}
              onEscolher={(tema) => escolher({ tema })}
            />
          ))}
        </div>
      </CardS>

      <CardS
        titulo="Tipografia e densidade"
        sub="Fonte de 9px a 22px e respiro das linhas. Abaixo de 13px os textos fixos da escala (--fs-*) acompanham a redução proporcionalmente."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="field">
            <Label htmlFor="aparencia-fonte">Tamanho da fonte: {aparencia.fonte}px</Label>
            <div className="flex items-center gap-3">
              <span className="text-[length:var(--fs-mini)] text-[var(--sig-muted)]">9</span>
              <Slider
                id="aparencia-fonte"
                min={9}
                max={22}
                step={1}
                value={[aparencia.fonte]}
                onValueChange={([v]) => escolher({ fonte: v })}
              />
              <span className="text-[length:var(--fs-mini)] text-[var(--sig-muted)]">22</span>
            </div>
          </div>
          <div className="field">
            <Label htmlFor="aparencia-densidade">Densidade</Label>
            <Select
              value={aparencia.densidade}
              onValueChange={(v) => escolher({ densidade: v as Densidade })}
            >
              <SelectTrigger id="aparencia-densidade" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(NOMES_DENSIDADE) as Densidade[]).map((d) => (
                  <SelectItem key={d} value={d}>
                    {NOMES_DENSIDADE[d]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardS>

      <CardS titulo="Largura e extensão vertical" sub="Limites de leitura e respiro das telas.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="field">
            <Label htmlFor="aparencia-largura">Largura máxima</Label>
            <Select
              value={String(aparencia.largura)}
              onValueChange={(v) => escolher({ largura: Number(v) })}
            >
              <SelectTrigger id="aparencia-largura" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LARGURAS.map((l) => (
                  <SelectItem key={l} value={String(l)}>
                    {l === 0 ? '100%' : `${l}px`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="field">
            <Label htmlFor="aparencia-extensao">
              Extensão vertical: {aparencia.extensao.toFixed(1)}x
            </Label>
            <div className="flex items-center gap-3">
              <span className="text-[length:var(--fs-mini)] text-[var(--sig-muted)]">0,6x</span>
              <Slider
                id="aparencia-extensao"
                min={0.6}
                max={2.2}
                step={0.1}
                value={[aparencia.extensao]}
                onValueChange={([v]) => escolher({ extensao: Number(v.toFixed(1)) })}
              />
              <span className="text-[length:var(--fs-mini)] text-[var(--sig-muted)]">2,2x</span>
            </div>
          </div>
        </div>
        <div className="mt-3">
          <Pill tone="t-accent">
            Salvo automaticamente neste navegador · chave “sigef-aparencia”
          </Pill>
        </div>
      </CardS>
    </div>
  )
}
