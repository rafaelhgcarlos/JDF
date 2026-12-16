import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, Zap } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { Link } from 'react-router'
import { ThemeSelector } from '@/shared/ui/theme-selector'
import toolsPhoto from './assets/ferramentas.webp'

function Brand({ caption = false }: { caption?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-heading text-3xl leading-none font-extrabold tracking-[-0.075em]">JDF</span>
      <Zap aria-hidden="true" className="size-5 fill-current text-accent" />
      {caption && <span className="ms-2 max-w-32 border-s border-brand-line ps-4 text-caption font-semibold text-brand-muted">Materiais e Serviços Elétricos</span>}
    </span>
  )
}

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background text-foreground theme-colors lg:grid-cols-2">
      <aside className="on-brand relative isolate hidden min-h-full overflow-hidden px-[clamp(2rem,4.4vw,5rem)] pt-[clamp(2rem,4vw,4rem)] lg:block">
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-20 h-[min(73%,56rem)] bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${toolsPhoto})` }} />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-brand via-brand/90 via-32% to-brand-deep/10 to-77%" />
        <Link to="/" aria-label="JDF · início" className="inline-flex min-h-11 items-center rounded-control"><Brand caption /></Link>
        <div className="relative mt-[clamp(3.5rem,10vh,7rem)] max-w-xl border-s border-brand-muted/45 ps-6 xl:ps-8">
          <span aria-hidden="true" className="absolute start-[-0.24rem] top-0 size-1.5 rounded-full bg-accent" />
          <p className="max-w-120 font-heading text-h1 font-bold tracking-tight">Crescendo junto<br />com você<span className="text-accent">.</span></p>
          <p className="mt-5 max-w-104 text-body-lg text-brand-muted">Gerencie os produtos, serviços e informações da sua loja em um só lugar.</p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col bg-background ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))] pb-[env(safe-area-inset-bottom)] theme-colors sm:px-8 lg:px-8 xl:px-12">
        <header className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-2 pt-[max(1rem,env(safe-area-inset-top))] lg:gap-x-4 lg:pt-7">
          <Link to="/" aria-label="JDF · início" className="flex min-h-11 items-center rounded-control text-brand-ink lg:hidden"><Brand /></Link>
          <Link to="/" className="hidden min-h-11 items-center gap-2 rounded-control text-body-sm font-semibold text-interactive hover:text-interactive-hover lg:flex">
            <ArrowLeft aria-hidden="true" className="size-4" /> Voltar ao site
          </Link>
          <ThemeSelector className="ms-auto max-sm:[&_label]:gap-1 max-sm:[&_label]:px-1.5" />
        </header>
        <main className="mx-auto flex w-full max-w-105 flex-1 flex-col justify-center py-9 sm:py-12">
          {children}
          <Link to="/" className="mt-6 inline-flex min-h-11 items-center gap-2 self-start rounded-control text-body-sm font-semibold text-interactive hover:text-interactive-hover lg:hidden">
            <ArrowLeft aria-hidden="true" className="size-4" /> Voltar ao site
          </Link>
        </main>
      </div>
    </div>
  )
}

export function AuthPanel({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const reduceMotion = useReducedMotion()
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [title])

  return (
    <m.section
      aria-labelledby="admin-auth-title"
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
    >
      <h1 ref={heading} id="admin-auth-title" tabIndex={-1} className="text-h2 tracking-tight focus:outline-none">{title}</h1>
      <p className="mt-3 text-body text-muted-foreground">{description}</p>
      {children}
    </m.section>
  )
}
