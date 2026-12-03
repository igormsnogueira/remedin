import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

import { pageOf, recordPageView } from '@/shared/analytics/pageViews'

export function usePageViewTracking(): void {
  const { pathname, search } = useLocation()
  const page = pageOf(pathname, search)

  // Trocar de página na paginação ou de estado não é um novo acesso.
  const last = useRef<string | null>(null)

  useEffect(() => {
    if (page === last.current) {
      return
    }

    last.current = page

    if (page) {
      recordPageView(page)
    }
  }, [page])
}
