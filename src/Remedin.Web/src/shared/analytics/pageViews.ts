import { send } from '@/shared/api/client'

const SESSION_KEY = 'remedin:session'

let memorySession: string | null = null

// O termo buscado não sai do navegador: a busca é registrada só como "/busca".
export function pageOf(pathname: string, search: string): string | null {
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return null
  }

  if (pathname === '/' && new URLSearchParams(search).get('q')) {
    return '/busca'
  }

  return pathname
}

// Identificador aleatório por aba, para contar sessões. Some quando a aba fecha.
export function sessionId(): string {
  try {
    const stored = sessionStorage.getItem(SESSION_KEY)

    if (stored) {
      return stored
    }

    const created = crypto.randomUUID()
    sessionStorage.setItem(SESSION_KEY, created)
    return created
  } catch {
    memorySession ??= crypto.randomUUID()
    return memorySession
  }
}

export function recordPageView(page: string): void {
  send('/visitas', { page, session: sessionId() })
}
