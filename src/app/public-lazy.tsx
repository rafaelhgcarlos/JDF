import { lazy } from 'react'
import type { ReactNode } from 'react'

const modules: Promise<void>[] = []

// O navegador mantém os chunks sob demanda. No servidor, os componentes precisam
// estar disponíveis antes de renderizar para não depender de scripts de Suspense.
export function publicLazy<Props extends object>(load: () => Promise<(props: Props) => ReactNode>) {
  if (!import.meta.env.SSR) return lazy(async () => ({ default: await load() }))
  let Component: (props: Props) => ReactNode
  modules.push(load().then((module) => { Component = module }))
  return (props: Props) => <Component {...props} />
}

export function preparePublicModules() {
  return Promise.all(modules)
}
