import { ArrowDown, ArrowLeft, ArrowRight, BellRing, Blend, ChevronDown, FormInput, Layers, List, MousePointer2, Palette, Type, Zap } from 'lucide-react'
import { LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react'
import { Link } from 'react-router'
import { buttonVariants } from '@/shared/ui/button-variants'
import { Container, PageHeader } from '@/shared/ui/layout'
import { ThemeSelector } from '@/shared/ui/theme-selector'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { Toast } from '@/shared/ui/toast'
import { TooltipProvider } from '@/shared/ui/tooltip'
import { cn } from '@/shared/lib/utils'
import { ButtonsDemo, CardsDemo, FormsDemo } from './Controls'
import { IconsDemo, PaletteDemo, TypographyDemo } from './Foundations'
import { FeedbackDemo, InteractionsDemo } from './Interactions'
import { BrandIdentity } from './BrandIdentity'
import { ImageUploaderDemo } from './ImageUploaderDemo'

const groups = [
  {
    title: 'Fundamentos',
    items: [
      { id: 'cores', name: 'Cores', icon: Palette },
      { id: 'tipografia', name: 'Tipografia', icon: Type },
      { id: 'icones', name: 'Ícones', icon: Blend },
      { id: 'identidade-da-marca', name: 'Identidade da marca', icon: Zap },
    ],
  },
  {
    title: 'Componentes',
    items: [
      { id: 'botoes', name: 'Botões', icon: MousePointer2 },
      { id: 'formularios', name: 'Formulários', icon: FormInput },
      { id: 'cartoes', name: 'Cartões e status', icon: Layers },
      { id: 'interacoes', name: 'Interações', icon: Zap },
      { id: 'feedback', name: 'Feedback', icon: BellRing },
      { id: 'imagens', name: 'Envio de imagens', icon: Layers },
    ],
  },
]

function ShowcaseIndex() {
  return (
    <nav aria-label="Seções do Design System" className="grid gap-4 lg:sticky lg:top-8 lg:gap-6">
      {groups.map(({ title, items }) => (
        <div key={title}>
          <p className="mb-1 px-2 text-caption font-semibold text-muted-foreground">{title}</p>
          <ul className="flex flex-wrap gap-x-1 lg:grid lg:gap-0.5">
            {items.map(({ id, name, icon: Icon }) => (
              <li key={id}>
                <a href={'#' + id} className="flex min-h-11 items-center gap-2 rounded-control px-2 text-label font-medium text-foreground transition-colors duration-standard hover:bg-muted lg:px-3">
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-interactive" />
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function BrandArtwork() {
  const reduceMotion = useReducedMotion()

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 end-0 hidden w-[41%] overflow-hidden lg:block">
      <div className="absolute inset-0 bg-brand-deep/25 [mask-image:linear-gradient(to_right,transparent,black_60%)]" />
      <div className="absolute top-1/2 start-1/2 grid size-62 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-brand-line">
        <div className="absolute inset-7 rounded-full border border-brand-line" />
        <div className="absolute -inset-x-11 h-px bg-brand-line" />
        <div className="absolute -inset-y-12 w-px bg-brand-line" />
        <div className="absolute top-0 size-2 -translate-y-1/2 rounded-full bg-accent" />
        <div className="absolute end-0 size-2 translate-x-1/2 rounded-full bg-primary" />
        <LazyMotion features={domAnimation}>
          <m.div
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className="relative grid size-28 place-items-center"
          >
            <BrandLogo variant="lightning" surface="compact" size="md" decorative className="w-24" />
          </m.div>
        </LazyMotion>
      </div>
    </div>
  )
}

export default function DesignSystemPage() {
  return (
    <TooltipProvider delayDuration={350}>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:z-70 focus:m-2 focus:rounded-control focus:bg-surface focus:p-3">Ir para o conteúdo</a>
      <header className="border-b border-border bg-surface pt-[env(safe-area-inset-top)] theme-colors">
        <Container className="flex min-h-17 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
          <Link to="/" aria-label="JDF, início" className="flex min-h-11 items-center rounded-control">
            <BrandLogo variant="auto" surface="theme" size="sm" decorative />
          </Link>
          <Link to="/" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'ms-auto')}><ArrowLeft aria-hidden="true" /> Início</Link>
          <ThemeSelector />
        </Container>
      </header>
      <Container className="grid min-w-0 gap-6 py-5 sm:py-8 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-8">
        <details className="group rounded-control border border-border bg-surface theme-colors lg:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-control px-3 text-label font-semibold [&::-webkit-details-marker]:hidden">
            <List aria-hidden="true" className="size-4 text-interactive" />
            Nesta página
            <ChevronDown aria-hidden="true" className="ms-auto size-4 transition-transform duration-standard group-open:rotate-180" />
          </summary>
          <div className="border-t border-border p-3"><ShowcaseIndex /></div>
        </details>
        <aside className="hidden lg:block">
          <ShowcaseIndex />
        </aside>
        <main id="conteudo" tabIndex={-1} className="grid min-w-0 gap-10 pb-8 sm:gap-12">
          <div className="on-brand relative isolate overflow-hidden rounded-feature theme-colors">
            <BrandArtwork />
            <div className="relative px-5 py-8 sm:px-8 sm:py-10 lg:me-[40%] lg:px-10 lg:py-12">
              <p className="mb-3 flex items-center gap-2 text-caption font-semibold tracking-wider text-brand-muted uppercase">
                <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" /> Ambiente de desenvolvimento
              </p>
              <PageHeader
                title="Design System"
                description="Identidade visual e componentes da JDF para o site público e o painel da loja."
                actions={<>
                  <a href="#botoes" className={buttonVariants()}>Explorar componentes <ArrowRight aria-hidden="true" /></a>
                  <a href="#cores" className={cn(buttonVariants({ variant: 'ghost' }), 'text-on-brand hover:bg-brand-line active:bg-brand-deep')}>
                    <ArrowDown aria-hidden="true" /> Ver cores
                  </a>
                </>}
              />
            </div>
          </div>
          <PaletteDemo />
          <BrandIdentity />
          <TypographyDemo />
          <IconsDemo />
          <ButtonsDemo />
          <FormsDemo />
          <CardsDemo />
          <InteractionsDemo />
          <FeedbackDemo />
          <ImageUploaderDemo />
        </main>
      </Container>
      <Toast />
    </TooltipProvider>
  )
}
