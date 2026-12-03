import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import type { AlternativesResult, MedicineAlternative } from '@/shared/api/types'

import { fetchAlternatives } from '../api/fetchAlternatives'
import { AlternativesSection } from './AlternativesSection'
import type { ComparisonReference } from './AlternativesSection'

vi.mock('../api/fetchAlternatives', () => ({ fetchAlternatives: vi.fn() }))

vi.mock('@/app/providers/useSelectedState', () => ({
  useSelectedState: () => ({ state: 'SC', origin: 'manual', setState: () => {} }),
}))

const reference: ComparisonReference = {
  milligrams: 50,
  strength: '50 mg',
  form: 'counted',
  release: 'normal',
  perUnit: 1.5,
  unitName: 'comprimido',
}

function alternative(index: number, overrides: Partial<MedicineAlternative> = {}): MedicineAlternative {
  const pricePerUnit = index / 10

  return {
    registrationNumber: String(100000000 + index),
    name: `MARCA ${index}`,
    manufacturer: null,
    presentation: '50 MG COM REV CT BL AL PLAS OPC X 30',
    consumerPrice: pricePerUnit * 30,
    dosageInMilligrams: 50,
    unitCount: 30,
    isCurrent: false,
    pricePerUnit,
    ...overrides,
  }
}

function respond(alternatives: MedicineAlternative[]): void {
  const result: AlternativesResult = {
    registrationNumber: '155840428',
    activeIngredient: 'LOSARTANA POTÁSSICA',
    state: 'SC',
    icmsRate: 17,
    alternatives,
    cheapestComparable: null,
    savingsPerUnit: null,
    notice: 'Medicamentos com o mesmo princípio ativo.',
  }

  vi.mocked(fetchAlternatives).mockResolvedValue(result)
}

function renderSection() {
  const router = createMemoryRouter([
    {
      path: '/',
      element: <AlternativesSection registrationNumber="155840428" reference={reference} />,
    },
  ])

  return render(<RouterProvider router={router} />)
}

describe('AlternativesSection', () => {
  it('mostra seis equivalentes e leva o foco ao primeiro dos que aparecem depois', async () => {
    const user = userEvent.setup()
    respond(Array.from({ length: 8 }, (_, index) => alternative(index + 1)))
    renderSection()

    const showMore = await screen.findByRole('button', { name: 'Mostrar mais 2' })
    expect(screen.queryByRole('link', { name: 'MARCA 7' })).not.toBeInTheDocument()

    await user.click(showMore)

    expect(screen.getByRole('link', { name: 'MARCA 7' })).toHaveFocus()
    expect(screen.queryByRole('button', { name: /Mostrar mais/ })).not.toBeInTheDocument()
  })

  it('separa as outras dosagens da comparação principal', async () => {
    respond([alternative(1), alternative(2, { dosageInMilligrams: 100, presentation: '100 MG COM REV CT BL X 30' })])
    renderSection()

    const otherDosages = await screen.findByText('Outras dosagens e formas (1)')

    expect(otherDosages.closest('details')).toContainElement(screen.getByRole('link', { name: 'MARCA 2', hidden: true }))
  })

  it('informa quando não há outro medicamento com preço', async () => {
    respond([alternative(1, { isCurrent: true })])
    renderSection()

    expect(
      await screen.findByText('Nenhum outro medicamento com o mesmo princípio ativo tem preço publicado.'),
    ).toBeInTheDocument()
  })
})
