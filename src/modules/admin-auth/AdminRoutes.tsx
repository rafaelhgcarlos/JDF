import { useState } from 'react'
import { ArrowLeft, LogOut } from 'lucide-react'
import { domAnimation, LazyMotion } from 'motion/react'
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router'
import { NotFoundPage } from '@/app/NotFoundPage'
import { Button } from '@/shared/ui/button'
import { Spinner } from '@/shared/ui/spinner'
import { ThemeSelector } from '@/shared/ui/theme-selector'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { AdminAuthProvider } from './AdminAuthProvider'
import { AuthLayout, AuthPanel } from './AuthLayout'
import { LoginPage } from './LoginPage'
import { RecoveryPage } from './RecoveryPage'
import { useAdminAuth } from './admin-auth-context'

function adminDestination(value: unknown) {
  return typeof value === 'string' && /^\/admin\/?(?:[?#][^\s\\]*)?$/.test(value) ? value : '/admin'
}

function AuthStatus() {
  const { state, session } = useAdminAuth()
  if (state.kind === 'unavailable') {
    const title = state.stage === 'authorization' ? 'Não foi possível verificar suas permissões' :
      state.stage === 'logout' ? 'Não foi possível encerrar sua sessão' : 'Serviço temporariamente indisponível'

    return (
      <AuthLayout>
        <AuthPanel title={title} description="Verifique sua conexão e tente novamente.">
          <div className="mt-7 flex flex-wrap gap-3">
            <Button size="lg" onClick={session.retry}>Tentar novamente</Button>
            {state.stage === 'authorization' && <Button variant="outline" size="lg" onClick={() => void session.logOut()}>Sair</Button>}
          </div>
        </AuthPanel>
      </AuthLayout>
    )
  }

  const verifying = state.kind === 'verifying'
  return (
    <AuthLayout>
      <AuthPanel title={verifying ? 'Verificando permissões' : 'Preparando o acesso'} description="Aguarde um instante.">
        <p role="status" className="mt-5 flex items-center gap-2 text-body-sm text-muted-foreground">
          <Spinner /> {verifying ? 'Verificando a autorização…' : 'Aguarde enquanto concluímos a operação…'}
        </p>
      </AuthPanel>
    </AuthLayout>
  )
}

function AdminGuestRoute() {
  const { state } = useAdminAuth()
  const { state: locationState } = useLocation()
  if (state.kind === 'authorized') return <Navigate replace to={adminDestination(locationState?.returnTo)} />
  if (state.kind === 'denied') return <Navigate replace to="/admin/acesso-negado" state={locationState} />
  if (state.kind !== 'anonymous' && state.kind !== 'authenticating') return <AuthStatus />
  return <AuthLayout><Outlet /></AuthLayout>
}

function ProtectedAdminRoute() {
  const { state } = useAdminAuth()
  const { pathname, search, hash } = useLocation()
  const returnTo = adminDestination(pathname + search + hash)
  if (state.kind === 'authorized') return <Outlet />
  if (state.kind === 'denied') return <Navigate replace to="/admin/acesso-negado" state={{ returnTo }} />
  if (state.kind === 'anonymous') return <Navigate replace to="/admin/login" state={{ returnTo }} />
  return <AuthStatus />
}

function AccessDeniedPage() {
  const { state, session } = useAdminAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [leaving, setLeaving] = useState(false)
  const [failed, setFailed] = useState(false)

  if (state.kind === 'authorized') return <Navigate replace to="/admin" />

  async function backToLogin() {
    setLeaving(true)
    setFailed(false)
    try {
      if (state.kind === 'denied') await session.leaveDenied()
      void navigate('/admin/login', { replace: true, state: location.state })
    } catch {
      setFailed(true)
      setLeaving(false)
    }
  }

  return (
    <AuthLayout>
      <AuthPanel title="Acesso restrito" description="Você não possui permissão para acessar esta área. Se precisar de acesso, fale com a pessoa responsável pela administração da loja.">
        {failed && <p role="alert" className="mt-5 text-body-sm text-destructive-text">Não foi possível encerrar a sessão. Tente novamente.</p>}
        <Button size="lg" className="mt-7" loading={leaving} onClick={() => void backToLogin()}><ArrowLeft aria-hidden="true" /> Voltar ao login</Button>
      </AuthPanel>
    </AuthLayout>
  )
}

function AdminHomePage() {
  const { state, session } = useAdminAuth()
  if (state.kind !== 'authorized') return null
  return (
    <div className="min-h-dvh bg-background px-[max(1rem,env(safe-area-inset-left))] text-foreground theme-colors sm:px-8">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-b border-border py-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <Link to="/" className="inline-flex min-h-11 items-center rounded-control" aria-label="JDF · início">
          <BrandLogo variant="auto" surface="theme" size="sm" decorative />
        </Link>
        <ThemeSelector />
      </header>
      <main className="mx-auto max-w-6xl py-12 sm:py-16">
        <AuthPanel title="Administração da JDF" description="Sua sessão administrativa está ativa.">
          {state.identity.email && <p className="mt-5 break-all text-body-sm text-muted-foreground">{state.identity.email}</p>}
          <Button onClick={() => void session.logOut()} size="lg" variant="outline" className="mt-7"><LogOut aria-hidden="true" /> Sair</Button>
        </AuthPanel>
      </main>
    </div>
  )
}

export default function AdminRoutes() {
  return (
    <LazyMotion features={domAnimation}>
      <AdminAuthProvider>
        <Routes>
          <Route element={<AdminGuestRoute />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="recuperar-senha" element={<RecoveryPage />} />
          </Route>
          <Route path="acesso-negado" element={<AccessDeniedPage />} />
          <Route element={<ProtectedAdminRoute />}>
            <Route index element={<AdminHomePage />} />
          </Route>
          <Route path="*" element={<AuthLayout><NotFoundPage /></AuthLayout>} />
        </Routes>
      </AdminAuthProvider>
    </LazyMotion>
  )
}
