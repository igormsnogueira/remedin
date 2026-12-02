import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  addFavorite,
  FAVORITES_LIMIT,
  getFavorites,
  removeFavorite,
  subscribe,
} from './favoritesStore'
import type { Favorite, FavoriteInput } from './favoritesStore'

const STORAGE_KEY = 'remedin:favorites'

const dipirona: FavoriteInput = {
  registrationNumber: '101000001',
  name: 'DIPIRONA',
  manufacturer: 'LABORATÓRIO EXEMPLO',
  activeIngredient: 'DIPIRONA MONOIDRATADA',
}

const losartana: FavoriteInput = {
  registrationNumber: '101000003',
  name: 'LOSARTANA POTÁSSICA',
  manufacturer: null,
  activeIngredient: 'LOSARTANA POTÁSSICA',
}

function stored(favorites: unknown): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites))
}

function favorite(registrationNumber: string): Favorite {
  return { ...dipirona, registrationNumber, savedAt: '2026-11-01T12:00:00.000Z' }
}

describe('favoritesStore', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('começa vazio', () => {
    expect(getFavorites()).toEqual([])
  })

  it('salva no navegador com a data em que foi adicionado', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-01T12:00:00.000Z'))

    addFavorite(dipirona)

    const expected = [{ ...dipirona, savedAt: '2026-12-01T12:00:00.000Z' }]
    expect(getFavorites()).toEqual(expected)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')).toEqual(expected)
  })

  it('coloca o mais recente no início', () => {
    addFavorite(dipirona)
    addFavorite(losartana)

    expect(getFavorites().map((item) => item.registrationNumber)).toEqual([
      losartana.registrationNumber,
      dipirona.registrationNumber,
    ])
  })

  it('não duplica um remédio já salvo', () => {
    addFavorite(dipirona)
    addFavorite(dipirona)

    expect(getFavorites()).toHaveLength(1)
  })

  it('remove pelo número de registro', () => {
    addFavorite(dipirona)
    addFavorite(losartana)

    removeFavorite(dipirona.registrationNumber)

    expect(getFavorites().map((item) => item.registrationNumber)).toEqual([
      losartana.registrationNumber,
    ])
  })

  it('respeita o limite de favoritos', () => {
    stored(Array.from({ length: FAVORITES_LIMIT }, (_, index) => favorite(String(index))))

    addFavorite(losartana)

    expect(getFavorites()).toHaveLength(FAVORITES_LIMIT)
    expect(getFavorites().some((item) => item.registrationNumber === losartana.registrationNumber)).toBe(false)
  })

  it('devolve a mesma lista enquanto nada muda', () => {
    addFavorite(dipirona)

    expect(getFavorites()).toBe(getFavorites())
  })

  it('ignora conteúdo corrompido no armazenamento', () => {
    localStorage.setItem(STORAGE_KEY, '{não é json')

    expect(getFavorites()).toEqual([])
  })

  it('descarta itens com formato inválido', () => {
    stored([favorite('1'), { registrationNumber: 2, name: 'X' }, null, 'texto'])

    expect(getFavorites()).toEqual([favorite('1')])
  })

  describe('notificações', () => {
    it('avisa os inscritos quando a lista muda', () => {
      const listener = vi.fn()
      const unsubscribe = subscribe(listener)

      addFavorite(dipirona)
      removeFavorite(dipirona.registrationNumber)
      unsubscribe()
      addFavorite(losartana)

      expect(listener).toHaveBeenCalledTimes(2)
    })

    it('reage a mudanças feitas em outra aba', () => {
      const listener = vi.fn()
      const unsubscribe = subscribe(listener)

      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }))
      window.dispatchEvent(new StorageEvent('storage', { key: 'outra-chave' }))
      unsubscribe()

      expect(listener).toHaveBeenCalledTimes(1)
    })
  })

  it('continua funcionando em memória quando o armazenamento está bloqueado', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Acesso negado', 'SecurityError')
    })

    // Módulo novo: o modo em memória vale até a página recarregar.
    vi.resetModules()
    const store = await import('./favoritesStore')

    store.addFavorite(dipirona)

    expect(store.getFavorites().map((item) => item.registrationNumber)).toEqual([
      dipirona.registrationNumber,
    ])
  })
})
