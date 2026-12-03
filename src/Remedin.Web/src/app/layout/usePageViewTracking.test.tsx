import { act, render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { recordPageView } from '@/shared/analytics/pageViews'

import { usePageViewTracking } from './usePageViewTracking'

vi.mock('@/shared/analytics/pageViews', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/analytics/pageViews')>()),
  recordPageView: vi.fn(),
}))

function Probe() {
  usePageViewTracking()
  return null
}

describe('usePageViewTracking', () => {
  it('registra cada página visitada uma vez, sem contar o painel', async () => {
    const router = createMemoryRouter([{ path: '*', element: <Probe /> }], { initialEntries: ['/'] })
    render(<RouterProvider router={router} />)

    for (const url of ['/?q=dipirona', '/?q=dipirona&pagina=2', '/admin', '/favoritos']) {
      await act(async () => {
        await router.navigate(url)
      })
    }

    expect(vi.mocked(recordPageView).mock.calls).toEqual([['/'], ['/busca'], ['/favoritos']])
  })
})
