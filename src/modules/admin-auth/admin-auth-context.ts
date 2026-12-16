import { createContext, useContext, useSyncExternalStore } from 'react'
import type { createAdminSession } from './admin-session'

export const AdminAuthContext = createContext<ReturnType<typeof createAdminSession> | null>(null)

export function useAdminAuth() {
  const session = useContext(AdminAuthContext)
  if (!session) throw new Error('AdminAuthProvider ausente.')
  const state = useSyncExternalStore(session.subscribe, session.getState)
  return { state, session }
}
