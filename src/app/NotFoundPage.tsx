import { useEffect, useRef } from 'react'
import { Link } from 'react-router'

export function NotFoundPage() {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <section aria-labelledby="not-found-title">
      <h1 id="not-found-title" ref={heading} tabIndex={-1} className="text-3xl font-bold sm:text-5xl">
        Página não encontrada
      </h1>
      <p className="mt-4 text-lg text-blue-100">Confira o endereço ou volte ao início.</p>
      <Link
        to="/"
        className="mt-8 inline-flex min-h-11 items-center rounded-lg bg-accent px-5 font-semibold text-brand focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        Voltar ao início
      </Link>
    </section>
  )
}
