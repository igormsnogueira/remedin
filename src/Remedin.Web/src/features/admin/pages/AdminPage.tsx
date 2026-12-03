import { useCallback, useState } from 'react'

import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

import type { AdminSession } from '../api/adminApi'
import { Dashboard } from '../components/Dashboard'
import { LoginForm } from '../components/LoginForm'
import { clearSession, loadSession, saveSession } from '../model/adminSession'

export function AdminPage() {
  useDocumentTitle('Painel')

  const [session, setSession] = useState<AdminSession | null>(() => loadSession())
  const [expired, setExpired] = useState(false)

  const signIn = useCallback((next: AdminSession) => {
    saveSession(next)
    setSession(next)
    setExpired(false)
  }, [])

  const signOut = useCallback((becauseExpired: boolean) => {
    clearSession()
    setSession(null)
    setExpired(becauseExpired)
  }, [])

  const handleSignOut = useCallback(() => signOut(false), [signOut])
  const handleExpired = useCallback(() => signOut(true), [signOut])

  if (!session) {
    return (
      <LoginForm
        notice={expired ? 'Sua sessão terminou. Entre de novo para continuar.' : null}
        onSignedIn={signIn}
      />
    )
  }

  return <Dashboard token={session.token} onSignOut={handleSignOut} onExpired={handleExpired} />
}
