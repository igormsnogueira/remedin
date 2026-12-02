import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { FAVORITES_LIMIT, getFavorites } from '../model/favoritesStore'
import type { FavoriteInput } from '../model/favoritesStore'

import { FavoriteButton } from './FavoriteButton'

const dipirona: FavoriteInput = {
  registrationNumber: '101000001',
  name: 'DIPIRONA',
  manufacturer: 'LABORATÓRIO EXEMPLO',
  activeIngredient: 'DIPIRONA MONOIDRATADA',
}

function storeFavorites(registrationNumbers: string[]): void {
  localStorage.setItem(
    'remedin:favorites',
    JSON.stringify(
      registrationNumbers.map((registrationNumber) => ({
        ...dipirona,
        registrationNumber,
        savedAt: '2026-11-01T12:00:00.000Z',
      })),
    ),
  )
}

describe('FavoriteButton', () => {
  it('salva e remove o remédio a cada clique', async () => {
    const user = userEvent.setup()
    render(<FavoriteButton medicine={dipirona} />)

    const button = screen.getByRole('button', { name: 'Favorito' })
    expect(button).toHaveAttribute('aria-pressed', 'false')

    await user.click(button)
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(getFavorites().map((item) => item.registrationNumber)).toEqual(['101000001'])

    await user.click(button)
    expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(getFavorites()).toEqual([])
  })

  it('aparece marcado quando o remédio já está salvo', () => {
    storeFavorites([dipirona.registrationNumber])

    render(<FavoriteButton medicine={dipirona} />)

    expect(screen.getByRole('button', { name: 'Favorito' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('inclui o nome do remédio no rótulo da versão compacta', () => {
    render(<FavoriteButton medicine={dipirona} compact />)

    expect(screen.getByRole('button', { name: 'Favorito: DIPIRONA' })).toBeInTheDocument()
  })

  it('bloqueia novos favoritos quando o limite é atingido', () => {
    storeFavorites(Array.from({ length: FAVORITES_LIMIT }, (_, index) => String(index)))

    render(<FavoriteButton medicine={dipirona} />)

    const button = screen.getByRole('button', { name: 'Favorito' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('title', `Limite de ${FAVORITES_LIMIT} favoritos atingido`)
  })

  it('permite remover um favorito mesmo com o limite atingido', () => {
    storeFavorites([
      dipirona.registrationNumber,
      ...Array.from({ length: FAVORITES_LIMIT - 1 }, (_, index) => String(index)),
    ])

    render(<FavoriteButton medicine={dipirona} />)

    expect(screen.getByRole('button', { name: 'Favorito' })).toBeEnabled()
  })
})
