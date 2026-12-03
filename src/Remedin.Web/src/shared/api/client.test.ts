import { describe, expect, it, vi } from 'vitest'

import { ApiError, get, post, query } from './client'

function respond(status: number, body?: unknown): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    ),
  )
}

describe('query', () => {
  it('monta a query string ignorando valores vazios', () => {
    expect(query({ q: 'dipirona', uf: 'SC', pagina: undefined, limite: '' })).toBe(
      '?q=dipirona&uf=SC',
    )
  })

  it('retorna vazio quando não há parâmetros', () => {
    expect(query({ pagina: undefined })).toBe('')
  })

  it('codifica acentos e espaços', () => {
    expect(query({ q: 'ácido fólico' })).toBe('?q=%C3%A1cido+f%C3%B3lico')
  })

  it('converte números em texto', () => {
    expect(query({ pagina: 2 })).toBe('?pagina=2')
  })
})

describe('get', () => {
  it('chama a API no endereço configurado e devolve o JSON', async () => {
    respond(200, [{ code: 'SC', name: 'Santa Catarina' }])

    const states = await get<{ code: string }[]>('/estados')

    expect(states).toEqual([{ code: 'SC', name: 'Santa Catarina' }])
    expect(fetch).toHaveBeenCalledWith(
      'http://api.test/estados',
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    )
  })

  it('usa a mensagem de erro enviada pela API', async () => {
    respond(400, { erro: "Informe o termo de busca em 'q'." })

    const error = await get('/medicamentos').catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 400, message: "Informe o termo de busca em 'q'." })
  })

  it('identifica recurso não encontrado mesmo sem corpo na resposta', async () => {
    respond(404)

    const error = await get('/medicamentos/999999999').catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).isNotFound).toBe(true)
    expect((error as ApiError).message).toBe('A requisição falhou com status 404.')
  })

  it('envia o token do painel no cabeçalho Authorization', async () => {
    respond(200, {})

    await get('/admin/resumo', undefined, 'token-do-painel')

    expect(fetch).toHaveBeenCalledWith(
      'http://api.test/admin/resumo',
      expect.objectContaining({
        headers: { Accept: 'application/json', Authorization: 'Bearer token-do-painel' },
      }),
    )
  })

  it('envia o corpo em JSON no POST', async () => {
    respond(200, { token: 'abc', expiresAt: '2026-12-03T20:00:00Z' })

    await post('/admin/login', { username: 'admin', password: 'segredo' })

    expect(fetch).toHaveBeenCalledWith(
      'http://api.test/admin/login',
      expect.objectContaining({
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'admin', password: 'segredo' }),
      }),
    )
  })

  it('repassa falhas de rede', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(get('/estados')).rejects.toThrow('Failed to fetch')
  })
})
