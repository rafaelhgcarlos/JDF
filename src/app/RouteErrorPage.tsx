import { useEffect, useRef } from 'react'
import { ArrowLeft, RotateCw } from 'lucide-react'
import { useRouteError } from 'react-router'
import { ThemeProvider } from '@/shared/theme/theme-provider'
import { Button } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'

export class RouteModuleLoadError extends Error {
  constructor(cause: unknown) {
    super('Falha ao carregar o módulo da página.', { cause })
  }
}

export function RouteErrorPage() {
  const error = useRouteError()
  const heading = useRef<HTMLHeadingElement>(null)
  const failedImport = error instanceof RouteModuleLoadError

  useEffect(() => { heading.current?.focus() }, [])

  return (
    <ThemeProvider>
      <main className="grid min-h-dvh place-items-center bg-background p-5 text-foreground">
        <section aria-labelledby="route-error-title" className="w-full max-w-md rounded-panel border border-border bg-surface p-6 shadow-raised sm:p-8">
          <h1 id="route-error-title" ref={heading} tabIndex={-1} className="text-h3">Não foi possível carregar a página</h1>
          <p className="mt-3 text-body-sm text-muted-foreground">
            {failedImport
              ? 'A página pode ter sido atualizada ou a conexão pode ter falhado. Recarregue para tentar novamente.'
              : 'Ocorreu um problema ao abrir esta página. Tente recarregar ou volte ao início.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button onClick={() => window.location.reload()}><RotateCw aria-hidden="true" /> Recarregar página</Button>
            <a href="/" className={buttonVariants({ variant: 'ghost' })}><ArrowLeft aria-hidden="true" /> Voltar ao início</a>
          </div>
        </section>
      </main>
    </ThemeProvider>
  )
}
