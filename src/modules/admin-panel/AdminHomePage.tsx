import { ArrowUpRight } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { Link } from 'react-router'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { buttonVariants } from '@/shared/ui/button-variants'

export function AdminHomePage() {
  const reduceMotion = useReducedMotion()
  return (
    <m.section
      aria-labelledby="admin-home-title"
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
      className="relative isolate flex min-h-66 items-center overflow-hidden rounded-panel border border-brand-line bg-brand-deep px-6 py-8 text-on-brand sm:min-h-64 sm:px-9 lg:px-12"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_88%_25%,var(--brand-line),transparent_65%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -end-38 top-14 -z-10 grid size-86 place-items-center rounded-full border border-brand-muted/20 opacity-65 sm:end-2 sm:top-1/2 sm:-translate-y-1/2 sm:opacity-100 lg:end-10">
        <div className="absolute inset-7 rounded-full border border-brand-muted/16" />
        <div className="absolute inset-14 rounded-full border border-brand-muted/13" />
        <div className="absolute inset-[5.25rem] grid place-items-center rounded-full border border-brand-muted/16 bg-brand-deep/65">
          <BrandLogo variant="lightning" surface="compact" size="sm" decorative className="rounded-control opacity-40 sm:opacity-100" />
        </div>
        <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-brand-muted/16" />
        <div className="absolute top-[15%] end-[15%] size-2 rounded-full bg-primary" />
      </div>
      <div className="relative max-w-lg sm:pe-24 lg:pe-0">
        <h2 id="admin-home-title" className="max-w-100 text-h2 text-pretty sm:text-h1">Administração da JDF</h2>
        <p className="mt-3 max-w-[33ch] text-body-sm text-brand-muted sm:text-body">Veja como a loja aparece para seus clientes.</p>
        <Link to="/" className={buttonVariants({ className: 'mt-6 focus-visible:outline-accent' })}>
          Abrir vitrine <ArrowUpRight aria-hidden="true" />
        </Link>
      </div>
    </m.section>
  )
}
