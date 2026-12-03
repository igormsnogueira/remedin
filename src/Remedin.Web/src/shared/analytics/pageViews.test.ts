import { describe, expect, it, vi } from 'vitest'

import { pageOf, recordPageView, sessionId } from './pageViews'

describe('pageOf', () => {
  it.each<[string, string, string | null]>([
    ['/', '', '/'],
    ['/', '?q=dipirona', '/busca'],
    ['/', '?q=', '/'],
    ['/medicamento/155840428', '?embalagem=123', '/medicamento/155840428'],
    ['/finalidades/C', '?pagina=2', '/finalidades/C'],
    ['/admin', '', null],
    ['/admin/qualquer', '', null],
  ])('registra %s%s como %s', (pathname, search, expected) => {
    expect(pageOf(pathname, search)).toBe(expected)
  })

  it('não leva o termo buscado', () => {
    expect(pageOf('/', '?q=remedio+para+depressao')).toBe('/busca')
  })
})

describe('sessionId', () => {
  it('mantém o mesmo identificador durante a sessão da aba', () => {
    const first = sessionId()

    expect(sessionId()).toBe(first)
    expect(sessionStorage.getItem('remedin:session')).toBe(first)
  })

  it('gera um identificador aleatório no formato UUID', () => {
    expect(sessionId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })
})

describe('recordPageView', () => {
  it('envia a página e a sessão sem esperar resposta', () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetch)

    recordPageView('/favoritos')

    expect(fetch).toHaveBeenCalledWith(
      'http://api.test/visitas',
      expect.objectContaining({ method: 'POST', keepalive: true }),
    )
    expect(JSON.parse(fetch.mock.calls[0]?.[1]?.body as string)).toEqual({
      page: '/favoritos',
      session: sessionId(),
    })
  })

  it('ignora falha de rede', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    expect(() => recordPageView('/')).not.toThrow()
    await Promise.resolve()
  })
})
