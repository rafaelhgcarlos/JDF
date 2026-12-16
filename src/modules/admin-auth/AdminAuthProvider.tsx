import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { AdminAuthContext } from './admin-auth-context'
import { createAdminSession } from './admin-session'

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [session] = useState(createAdminSession)
  useEffect(() => session.start(), [session])
  return <AdminAuthContext value={session}>{children}</AdminAuthContext>
}
