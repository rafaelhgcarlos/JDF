import { useEffect, useRef } from 'react'
import { useNavigationType } from 'react-router'

export function HomePage() {
  const heading = useRef<HTMLHeadingElement>(null)
  const navigationType = useNavigationType()

  useEffect(() => {
    if (navigationType !== 'POP') {
      heading.current?.focus()
    }
  }, [navigationType])

  return (
    <section aria-labelledby="home-title" className="max-w-3xl">
      <h1
        id="home-title"
        ref={heading}
        tabIndex={-1}
        className="text-display"
      >
        <span className="block text-primary">JDF</span>{' '}
        Materiais e Serviços Elétricos
      </h1>
      <p className="mt-6 text-body-lg text-brand-muted">Crescendo junto com você!</p>
    </section>
  )
}
