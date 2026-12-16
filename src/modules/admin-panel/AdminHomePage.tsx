import { useEffect, useState } from 'react'
import { ChevronDown, Plus, Settings } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { Link } from 'react-router'
import lightning from '@/assets/brand/jdf-lightning-isolated.webp'
import { buttonVariants } from '@/shared/ui/button-variants'
import { Button } from '@/shared/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { useAdminAuth } from '@/modules/admin-auth/admin-auth-context'
import { adminQuickActions, findAdminModule } from './admin-navigation'

function greetingForHour(hour: number) {
  if (hour >= 5 && hour < 12) return 'Bom dia'
  if (hour >= 12 && hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

function QuickActions() {
  const items = adminQuickActions()
  const reduced = useReducedMotion()
  if (!items.length) {
    const settings = findAdminModule('/admin/configuracoes')
    return settings && (
      <Link to={settings.href} className={buttonVariants({ className: 'mt-4 focus-visible:outline-accent' })}>
        <Settings aria-hidden="true" /> Configurar loja
      </Link>
    )
  }
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button className="mt-4 focus-visible:outline-accent"><Plus aria-hidden="true" /> Criar novo <ChevronDown aria-hidden="true" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" aria-label="Criar novo" asChild>
        <m.div initial={reduced ? false : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.15 }}>
          {items.map(({ href, icon: Icon, label }) => (
            <DropdownMenuItem key={href} asChild>
              <Link to={href}><Icon aria-hidden="true" /> {label}</Link>
            </DropdownMenuItem>
          ))}
        </m.div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AdminHomePage() {
  const reduceMotion = useReducedMotion()
  const { state } = useAdminAuth()
  const [greeting, setGreeting] = useState(() => greetingForHour(new Date().getHours()))
  const name = state.kind === 'authorized' ? state.identity.displayName?.trim().split(/\s+/, 1)[0] : undefined
  const title = name && !name.includes('@') ? `${greeting}, ${name}!` : `${greeting}!`

  useEffect(() => {
    const timer = window.setInterval(() => setGreeting(greetingForHour(new Date().getHours())), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <m.section
      aria-labelledby="admin-home-title"
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
      className="relative isolate flex min-h-[210px] items-center overflow-hidden rounded-panel border border-brand-line bg-brand-deep px-5 py-6 text-on-brand shadow-raised sm:px-8 lg:px-10"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_88%_25%,var(--brand-line),transparent_65%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -end-27 top-[62%] -z-10 grid size-68 -translate-y-1/2 place-items-center opacity-45 sm:end-7 sm:top-1/2 sm:opacity-100 lg:end-14">
        <m.div
          className="absolute inset-0 rounded-full border border-brand-muted/20"
          initial={false}
          animate={reduceMotion ? { scale: 1, opacity: 1 } : { scale: [1, 1.04, 1], opacity: [1, 0.72, 1] }}
          transition={reduceMotion ? { duration: 0 } : { duration: 4, ease: 'easeInOut' }}
        >
          <div className="absolute inset-6 rounded-full border border-brand-muted/16" />
          <div className="absolute inset-12 rounded-full border border-brand-muted/13" />
          <div className="absolute inset-18 rounded-full border border-brand-muted/16" />
          <div className="absolute top-[21%] end-[14%] size-1.5 rounded-full bg-primary" />
        </m.div>
        <img src={lightning} alt="" width={188} height={443} className="h-23 w-auto object-contain sm:h-27" />
      </div>
      <div className="relative min-w-0 sm:pe-60">
        <h2 id="admin-home-title" className="max-w-[30ch] text-[1.65rem] leading-tight text-pretty wrap-anywhere sm:text-3xl lg:text-4xl">{title}</h2>
        <p className="mt-2 max-w-[48ch] text-body-sm text-brand-muted sm:text-body">Gerencie sua loja, seus produtos e serviços em um só lugar.</p>
        <QuickActions />
      </div>
    </m.section>
  )
}
