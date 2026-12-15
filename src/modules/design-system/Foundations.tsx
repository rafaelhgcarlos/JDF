import { ArrowRight, CheckCircle2, CircleAlert, Cable, Lightbulb, Plug, Wrench, Zap } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Section, SectionHeading } from '@/shared/ui/layout'
import { Separator } from '@/shared/ui/separator'

const palette = [
  { title: 'Azul profundo', token: '--brand', color: 'bg-brand text-on-brand', use: 'Marca e superfícies institucionais' },
  { title: 'Azul institucional', token: '--secondary', color: 'bg-secondary text-secondary-foreground', use: 'Ações secundárias' },
  { title: 'Laranja principal', token: '--primary', color: 'bg-primary text-primary-foreground', use: 'Ações principais' },
  { title: 'Amarelo elétrico', token: '--accent', color: 'bg-accent text-accent-foreground', use: 'Destaques e foco em azul' },
  { title: 'Superfície', token: '--surface', color: 'bg-surface text-foreground', use: 'Superfícies e cartões' },
  { title: 'Fundo', token: '--background', color: 'bg-background text-foreground', use: 'Fundo da aplicação' },
]

const semanticColors = [
  { title: 'Texto', token: '--foreground', color: 'bg-foreground' },
  { title: 'Superfície elevada', token: '--surface-elevated', color: 'bg-surface-elevated' },
  { title: 'Apoio', token: '--muted', color: 'bg-muted' },
  { title: 'Borda', token: '--border', color: 'bg-border' },
  { title: 'Sucesso', token: '--success', color: 'bg-success' },
  { title: 'Atenção', token: '--warning', color: 'bg-warning' },
  { title: 'Erro', token: '--destructive-text', color: 'bg-destructive-text' },
  { title: 'Foco', token: '--focus', color: 'bg-focus' },
]

export function PaletteDemo() {
  return (
    <Section id="cores" aria-labelledby="cores-titulo">
      <SectionHeading id="cores-titulo" title="Paleta de cores" description="Cores da marca e seus papéis na interface." />
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        {palette.map(({ title, token, color, use }) => (
          <li key={token}>
            <Card className="h-full overflow-hidden shadow-none">
              <div className={'flex h-18 items-end border-b border-border px-3 pb-2 theme-colors sm:h-23 sm:px-4 ' + color}>
                <code className="text-caption font-semibold">{token}</code>
              </div>
              <div className="grid gap-1 px-3 py-3 sm:px-4">
                <h3 className="text-label">{title}</h3>
                <p className="text-caption text-muted-foreground">{use}</p>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      <Card>
        <CardHeader><CardTitle>Tokens semânticos</CardTitle></CardHeader>
        <CardContent>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {semanticColors.map(({ title, token, color }) => (
              <li key={token} className="flex min-w-0 items-center gap-2.5">
                <span aria-hidden="true" className={'size-8 shrink-0 rounded-lg border border-border theme-colors ' + color} />
                <div className="min-w-0">
                  <span className="block text-caption font-semibold">{title}</span>
                  <code className="block text-caption break-all text-muted-foreground">{token}</code>
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </Section>
  )
}

const scales = [
  { name: 'Display', size: 'text-display', sample: 'Energia' },
  { name: 'H1', size: 'text-h1', sample: 'Materiais elétricos' },
  { name: 'H2', size: 'text-h2', sample: 'Nossos serviços' },
  { name: 'H3', size: 'text-h3', sample: 'Instalação elétrica' },
  { name: 'H4', size: 'text-h4', sample: 'Especificações' },
  { name: 'H5', size: 'text-h5', sample: 'Detalhes técnicos' },
  { name: 'H6', size: 'text-h6', sample: 'Disponibilidade' },
  { name: 'Body Large', size: 'text-body-lg', sample: 'Materiais para a sua instalação.' },
  { name: 'Body Medium', size: 'text-body', sample: 'Consulte as opções para a sua obra.' },
  { name: 'Body Small', size: 'text-body-sm', sample: 'As informações podem variar.' },
  { name: 'Label', size: 'text-label', sample: 'Nome do material' },
  { name: 'Caption', size: 'text-caption', sample: 'Exemplo de conteúdo auxiliar' },
]

export function TypographyDemo() {
  return (
    <Section id="tipografia" aria-labelledby="tipografia-titulo">
      <SectionHeading id="tipografia-titulo" title="Tipografia" description="Plus Jakarta Sans nos títulos. Inter no texto e nos controles." />
      <Card>
        <CardContent className="grid gap-3">
          {scales.map(({ name, size, sample }, index) => (
            <div key={name} className="grid gap-3">
              {index > 0 && <Separator />}
              <div className="grid min-w-0 items-baseline gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4">
                <code className="text-caption text-muted-foreground">{name}</code>
                <p className={size + (index < 7 ? ' font-heading font-bold tracking-tight' : '')}>{sample}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </Section>
  )
}

const icons = [
  { icon: Zap, label: 'Energia' },
  { icon: Cable, label: 'Cabos' },
  { icon: Lightbulb, label: 'Iluminação' },
  { icon: Plug, label: 'Conexão' },
  { icon: Wrench, label: 'Manutenção' },
  { icon: ArrowRight, label: 'Avançar' },
  { icon: CheckCircle2, label: 'Sucesso' },
  { icon: CircleAlert, label: 'Atenção' },
]

export function IconsDemo() {
  return (
    <Section id="icones" aria-labelledby="icones-titulo">
      <SectionHeading id="icones-titulo" title="Ícones" description="Ícones Lucide para identificar ações, categorias e mensagens." />
      <Card>
        <CardContent>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
            {icons.map(({ icon: Icon, label }) => (
              <li key={label} className="grid min-w-0 place-items-center gap-2 rounded-control bg-background px-1 py-4 text-center">
                <Icon aria-hidden="true" className="size-6 text-interactive" />
                <span className="text-caption text-muted-foreground">{label}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </Section>
  )
}
