import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { Link } from 'react-router'
import { ThemeSelector } from '@/shared/ui/theme-selector'
import { BrandLogo } from '@/shared/ui/brand-logo'
import toolsPhoto from './assets/ferramentas.webp'

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background text-foreground theme-colors lg:grid-cols-2">
      <aside className="on-brand relative isolate hidden min-h-full overflow-hidden bg-brand px-[clamp(2rem,4.4vw,5rem)] pt-[clamp(2rem,4vw,4rem)] lg:block" style={{ backgroundImage: 'var(--brand-gradient-blue)' }}>
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-20 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url(${toolsPhoto})`,
            backgroundPosition: 'center 54%',
            transform: 'translate3d(0, 5%, 0) scale(1.04)',
            maskImage: 'linear-gradient(to bottom, transparent 0%, transparent 12%, rgba(0, 0, 0, 0.15) 25%, rgba(0, 0, 0, 0.45) 40%, rgba(0, 0, 0, 0.85) 58%, #000 78%, #000 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, transparent 12%, rgba(0, 0, 0, 0.15) 25%, rgba(0, 0, 0, 0.45) 40%, rgba(0, 0, 0, 0.85) 58%, #000 78%, #000 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ backgroundImage: 'radial-gradient(ellipse 62% 32% at 40% 41%, rgb(8 26 54 / 48%) 0%, rgb(8 26 54 / 26%) 48%, transparent 100%), linear-gradient(180deg, rgb(38 48 99 / 7%) 0%, transparent 34%, rgb(8 26 54 / 6%) 63%, transparent 100%)' }}
        />
        <Link to="/" aria-label="JDF · início" className="inline-flex min-h-11 items-center rounded-control">
          <BrandLogo variant="orange" surface="institutional" size="responsive" decorative />
        </Link>
        <div className="relative mt-[clamp(3.5rem,10vh,7rem)] max-w-xl border-s border-brand-muted/45 ps-6 xl:ps-8">
          <span aria-hidden="true" className="absolute start-[-0.24rem] top-0 size-1.5 rounded-full bg-accent" />
          <p className="max-w-120 font-heading text-h1 font-bold tracking-tight">Crescendo junto<br />com você<span className="text-accent">.</span></p>
          <p className="mt-5 max-w-104 text-body-lg text-brand-muted">Gerencie os produtos, serviços e informações da sua loja em um só lugar.</p>
        </div>
      </aside>
      <div className="flex min-h-dvh min-w-0 flex-col bg-background ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))] pb-[env(safe-area-inset-bottom)] theme-colors sm:px-8 lg:px-8 xl:px-12">
        <header className="flex min-w-0 shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-2 pt-[max(1rem,env(safe-area-inset-top))] lg:gap-x-4 lg:pt-7">
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-control text-body-sm font-semibold text-interactive hover:text-interactive-hover">
            <ArrowLeft aria-hidden="true" className="size-4" /> Voltar ao site
          </Link>
          <ThemeSelector className="ms-auto" />
        </header>
        <main className="mx-auto flex w-full max-w-105 flex-1 -translate-y-[clamp(0px,3.2dvh,28px)] flex-col justify-center gap-[clamp(1.75rem,4dvh,2.25rem)] py-[clamp(0.5rem,2dvh,1rem)] lg:translate-y-0 lg:gap-10 lg:py-12">
          <div className="relative isolate flex justify-center lg:hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ backgroundImage: 'radial-gradient(ellipse at center, var(--auth-logo-glow-start) 0%, var(--auth-logo-glow-mid) 40%, transparent 75%)' }}
            />
            <BrandLogo variant="auto" surface="theme" size="md" className="relative z-10 w-[clamp(10rem,46vw,12.5rem)]" />
          </div>
          {children}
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
      transition={{ duration: reduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <h1 ref={heading} id="admin-auth-title" tabIndex={-1} className="text-center text-h2 tracking-tight focus:outline-none lg:text-start">{title}</h1>
      <p className="mt-3 text-center text-body text-muted-foreground lg:text-start">{description}</p>
      {children}
    </m.section>
  )
}
