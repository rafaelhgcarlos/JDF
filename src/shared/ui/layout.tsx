import type { ComponentProps, ReactNode, Ref } from 'react'
import { cn } from '@/shared/lib/utils'

export function Container({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={cn('mx-auto w-full max-w-content [--gutter:1rem] pr-[max(var(--gutter),env(safe-area-inset-right))] pl-[max(var(--gutter),env(safe-area-inset-left))] sm:[--gutter:1.5rem] lg:[--gutter:2rem]', className)} />
}

export function Section({ className, ...props }: ComponentProps<'section'>) {
  return <section {...props} className={cn('min-w-0 scroll-mt-8 space-y-5', className)} />
}

type HeadingProps = { title: string; description?: ReactNode; actions?: ReactNode; id?: string; className?: string }

export function SectionHeading({ id, title, description, actions, className }: HeadingProps) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-3', className)}>
      <div className="min-w-0">
        <h2 id={id} className="text-h2">{title}</h2>
        {description && <p className="mt-2 max-w-prose text-body-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function PageHeader({ id, title, description, actions, className, headingRef }: HeadingProps & { headingRef?: Ref<HTMLHeadingElement> }) {
  return (
    <header className={cn('grid min-w-0 gap-4', className)}>
      <div className="min-w-0">
        <h1 id={id} ref={headingRef} tabIndex={headingRef ? -1 : undefined} className="text-h1">{title}</h1>
        {description && <p className="mt-3 max-w-prose text-body-lg">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
