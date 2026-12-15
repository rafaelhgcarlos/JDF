import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { cn } from '@/shared/lib/utils'
import { buttonVariants } from '@/shared/ui/button-variants'

export function NotFoundPage() {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <section aria-labelledby="not-found-title">
      <h1 id="not-found-title" ref={heading} tabIndex={-1} className="text-h1">
        Página não encontrada
      </h1>
      <p className="mt-4 text-body-lg text-brand-muted">Confira o endereço ou volte ao início.</p>
      <Link
        to="/"
        className={cn(buttonVariants(), 'mt-8')}
      >
        Voltar ao início
      </Link>
    </section>
  )
}
