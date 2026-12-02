import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useQuery } from './useQuery'

describe('useQuery', () => {
  it('fica ocioso quando não há requisição', () => {
    const { result } = renderHook(() => useQuery(null, []))

    expect(result.current).toEqual({ status: 'idle' })
  })

  it('carrega e devolve os dados', async () => {
    const request = vi.fn().mockResolvedValue(['SC', 'SP'])

    const { result } = renderHook(() => useQuery(request, []))

    expect(result.current).toEqual({ status: 'loading' })
    await waitFor(() =>
      expect(result.current).toEqual({ status: 'success', data: ['SC', 'SP'], stale: false }),
    )
  })

  it('devolve o erro da requisição', async () => {
    const { result } = renderHook(() =>
      useQuery(() => Promise.reject(new Error('Serviço indisponível')), []),
    )

    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current).toMatchObject({ error: { message: 'Serviço indisponível' } })
  })

  it('converte falhas que não são Error em mensagem genérica', async () => {
    const { result } = renderHook(() => useQuery(() => Promise.reject('falha'), []))

    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current).toMatchObject({ error: { message: 'Falha inesperada.' } })
  })

  describe('quando as dependências mudam', () => {
    function searchHook(request: (term: string, signal: AbortSignal) => Promise<string>) {
      return renderHook(({ term }) => useQuery((signal) => request(term, signal), [term]), {
        initialProps: { term: 'dipirona' },
      })
    }

    it('mantém os dados anteriores marcados como desatualizados', async () => {
      const request = vi.fn((term: string) =>
        term === 'dipirona' ? Promise.resolve('resultado da dipirona') : new Promise<string>(() => {}),
      )

      const { result, rerender } = searchHook(request)
      await waitFor(() => expect(result.current.status).toBe('success'))

      rerender({ term: 'losartana' })

      expect(result.current).toEqual({
        status: 'success',
        data: 'resultado da dipirona',
        stale: true,
      })
    })

    it('cancela a requisição anterior', async () => {
      const signals: AbortSignal[] = []
      const request = vi.fn((_term: string, signal: AbortSignal) => {
        signals.push(signal)
        return new Promise<string>(() => {})
      })

      const { rerender } = searchHook(request)
      rerender({ term: 'losartana' })

      await waitFor(() => expect(signals).toHaveLength(2))
      expect(signals[0]?.aborted).toBe(true)
      expect(signals[1]?.aborted).toBe(false)
    })

    it('ignora o erro de uma requisição cancelada', async () => {
      const request = vi.fn(
        (term: string, signal: AbortSignal) =>
          new Promise<string>((resolve, reject) => {
            if (term === 'losartana') {
              resolve('resultado da losartana')
              return
            }

            signal.addEventListener('abort', () => reject(new DOMException('Cancelada', 'AbortError')))
          }),
      )

      const { result, rerender } = searchHook(request)
      rerender({ term: 'losartana' })

      await waitFor(() =>
        expect(result.current).toEqual({
          status: 'success',
          data: 'resultado da losartana',
          stale: false,
        }),
      )
    })
  })
})
