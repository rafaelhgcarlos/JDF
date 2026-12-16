import { adminAuthService, isExpiredSession } from './admin-auth-service'
import type { AdminCredentials, AdminIdentity } from './admin-auth-service'

type SessionState =
  | { kind: 'initializing' | 'authenticating' | 'verifying' | 'denied' | 'signing-out' }
  | { kind: 'anonymous'; expired?: boolean }
  | { kind: 'authorized'; identity: AdminIdentity }
  | { kind: 'unavailable'; stage: 'initialization' | 'authorization' | 'logout' }

const verificationTimeout = 12_000

export function createAdminSession(service = adminAuthService) {
  let state: SessionState = { kind: 'initializing' }
  let mounted = false
  let identity: AdminIdentity | null = null
  let connection = 0
  let accessRequest = 0
  let stopIdentity: (() => void) | undefined
  let stopAccess: (() => void) | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let closing: Promise<void> | undefined
  const listeners = new Set<() => void>()

  function getState() {
    return state
  }

  function update(next: SessionState) {
    if (!mounted) return
    state = next
    for (const listener of listeners) listener()
  }

  function clearTimer() {
    clearTimeout(timer)
    timer = undefined
  }

  function monitor(stage: 'initialization' | 'authorization') {
    clearTimer()
    timer = setTimeout(() => update({ kind: 'unavailable', stage }), verificationTimeout)
  }

  function closeAccess() {
    accessRequest += 1
    clearTimer()
    stopAccess?.()
    stopAccess = undefined
  }

  function closeObservers() {
    connection += 1
    stopIdentity?.()
    stopIdentity = undefined
    closeAccess()
    identity = null
  }

  function endAuthSession() {
    closing ??= Promise.resolve().then(service.signOut).finally(() => { closing = undefined })
    return closing
  }

  async function logOut(expired = false) {
    closeAccess()
    update({ kind: 'signing-out' })
    try {
      await endAuthSession()
      identity = null
      update({ kind: 'anonymous', expired })
    } catch {
      update({ kind: 'unavailable', stage: 'logout' })
    }
  }

  function watchAccess(user: AdminIdentity) {
    const request = accessRequest
    update({ kind: 'verifying' })
    monitor('authorization')

    function fail(error: unknown) {
      if (request !== accessRequest) return
      closeAccess()
      if (isExpiredSession(error)) void logOut(true)
      else update({ kind: 'unavailable', stage: 'authorization' })
    }

    try {
      const stop = service.watchAccess(user.uid, (access) => {
        if (request !== accessRequest) return
        if (access === 'unverified') {
          if (state.kind === 'authorized') {
            update({ kind: 'verifying' })
            monitor('authorization')
          }
          return
        }

        clearTimer()
        if (access === 'allowed') {
          update({ kind: 'authorized', identity: user })
        } else {
          closeAccess()
          update({ kind: 'denied' })
          void endAuthSession().catch(() => {})
        }
      }, fail)
      if (request === accessRequest) stopAccess = stop
      else stop()
    } catch (error) {
      fail(error)
    }
  }

  function observe() {
    closeObservers()
    const current = connection
    update({ kind: 'initializing' })
    monitor('initialization')
    try {
      stopIdentity = service.watchIdentity((user) => {
        if (current !== connection || state.kind === 'denied' || state.kind === 'signing-out') return
        if (user && user.uid === identity?.uid) return
        const expired = identity !== null && user === null
        identity = user
        closeAccess()
        if (user) watchAccess(user)
        else if (state.kind !== 'authenticating' && state.kind !== 'anonymous') update({ kind: 'anonymous', expired })
      })
    } catch {
      clearTimer()
      update({ kind: 'unavailable', stage: 'initialization' })
    }
  }

  return {
    start() {
      mounted = true
      observe()
      return () => {
        mounted = false
        closeObservers()
      }
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    getState,
    retry() {
      if (state.kind === 'unavailable' && state.stage === 'logout') void logOut()
      else observe()
    },
    async signIn(credentials: AdminCredentials) {
      if (state.kind !== 'anonymous') return
      update({ kind: 'authenticating' })
      try {
        await service.signIn(credentials)
      } catch (error) {
        if (getState().kind === 'authenticating') update({ kind: 'anonymous' })
        throw error
      }
    },
    async leaveDenied() {
      await endAuthSession()
      identity = null
      update({ kind: 'anonymous' })
    },
    logOut,
    recover: service.recover,
  }
}
