import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { domAnimation, LazyMotion } from 'motion/react'
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router'
import { NotFoundPage } from '@/app/NotFoundPage'
import { Button } from '@/shared/ui/button'
import { Spinner } from '@/shared/ui/spinner'
import { AdminLayout } from '@/modules/admin-panel/AdminLayout'
import { adminDestination, availableAdminModules } from '@/modules/admin-panel/admin-navigation'
import { AdminAuthProvider } from './AdminAuthProvider'
import { AuthLayout, AuthPanel } from './AuthLayout'
import { LoginPage } from './LoginPage'
import { RecoveryPage } from './RecoveryPage'
import { useAdminAuth } from './admin-auth-context'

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
            <Route element={<AdminLayout />}>
              {availableAdminModules.map(({ segment, page: Page }) => segment
                ? <Route key={segment} path={segment + '/*'} element={<Page />} />
                : <Route key="inicio" index element={<Page />} />,
              )}
            </Route>
          </Route>
          <Route path="*" element={<AuthLayout><NotFoundPage /></AuthLayout>} />
        </Routes>
      </AdminAuthProvider>
    </LazyMotion>
  )
}
