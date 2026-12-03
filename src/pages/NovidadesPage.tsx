import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Input } from '@/components/ui/input'
import { PageHead } from '@/components/shell'
import { NOVIDADES, type NoticiaLegislacao } from '@/manual/novidades'

const CORES_CATEGORIA: Record<NoticiaLegislacao['categoria'], string> = {
  'Reforma Tributária': 'bg-[#EFF6FF] text-[#1D4ED8]',
  'EFD ICMS/IPI': 'bg-[#FEF3C7] text-[#92400E]',
  'EFD Contribuições': 'bg-[#F3E8FF] text-[#6B21A8]',
  'EFD IBS/CBS': 'bg-[#DCFCE7] text-[#166534]',
  SEFAZ: 'bg-[#FEE2E2] text-[#991B1B]',
}

/** Aba Novidades: cards de atualizações de legislação (Reforma Tributária, EFD). */
export default function NovidadesPage() {
  const [busca, setBusca] = useState('')
  const termo = busca.trim().toLowerCase()
  const lista = NOVIDADES.filter((n) =>
    termo
      ? `${n.titulo} ${n.resumo} ${n.detalhe} ${n.categoria} ${n.fonte}`
          .toLowerCase()
          .includes(termo)
      : true,
  )

  return (
    <div className="space-y-4">
      <PageHead
        titulo="Novidades"
        subtitulo="Atualizações de legislação fiscal — Reforma Tributária, EFD e SEFAZ"
      />

      <Input
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar em títulos, resumos, detalhes e fontes…"
        aria-label="Buscar novidades"
        className="max-w-md"
      />

      {lista.length === 0 ? (
        <p className="text-sm text-muted-foreground" role="status">
          Nenhuma novidade encontrada para “{busca}”.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {lista.map((n) => (
            <Card key={n.id} className="rounded-[20px] border bg-white">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Badge className={CORES_CATEGORIA[n.categoria] ?? 'bg-muted'}>
                    {n.categoria}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{n.dataBR}</span>
                </div>
                <CardTitle className="text-base leading-snug">{n.titulo}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">{n.resumo}</p>
                <Accordion type="single" collapsible>
                  <AccordionItem value={`det-${n.id}`} className="border-b-0">
                    <AccordionTrigger className="text-sm py-2">Ver detalhes</AccordionTrigger>
                    <AccordionContent className="space-y-2 text-sm">
                      {n.detalhe.split('\n\n').map((par, i) => (
                        <p key={i}>{par}</p>
                      ))}
                      <p className="text-xs text-muted-foreground">Fonte: {n.fonte}</p>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
                {n.categoria === 'Reforma Tributária' && (
                  <Link
                    to="/reforma"
                    className="inline-block text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                  >
                    Abrir Reforma Tributária →
                  </Link>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
