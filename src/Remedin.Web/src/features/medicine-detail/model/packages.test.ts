import { describe, expect, it } from 'vitest'

import type { PresentationDetail } from '@/shared/api/types'

import { groupPackages } from './packages'

function presentation(overrides: Partial<PresentationDetail> = {}): PresentationDetail {
  return {
    ggremCode: '500000001',
    description: '50 MG COM REV CT BL AL PLAS OPC X 30',
    hospitalOnly: false,
    soldRecently: true,
    consumerPrice: 30,
    factoryPrice: 20,
    institutional: false,
    ...overrides,
  }
}

describe('groupPackages', () => {
  it('monta o título com o conteúdo e a dosagem', () => {
    const [option] = groupPackages([presentation()], 'pharmacy')

    expect(option?.title).toBe('30 comprimidos revestidos · 50 mg')
    expect(option?.key).toBe('500000001')
  })

  it('ordena pelo preço e deixa embalagens sem preço por último', () => {
    const options = groupPackages(
      [
        presentation({ ggremCode: 'a', description: '50 MG COM REV CT BL X 30', consumerPrice: 30 }),
        presentation({ ggremCode: 'b', description: '50 MG COM REV CT BL X 60', consumerPrice: null }),
        presentation({ ggremCode: 'c', description: '50 MG COM REV CT BL X 10', consumerPrice: 10 }),
      ],
      'pharmacy',
    )

    expect(options.map((option) => option.key)).toEqual(['c', 'a', 'b'])
  })

  it('agrupa embalagens com mesmo conteúdo e mesmo preço', () => {
    const options = groupPackages(
      [
        presentation({ ggremCode: 'a', description: '50 MG COM REV CT BL AL PLAS OPC X 30' }),
        presentation({ ggremCode: 'b', description: '50 MG COM REV CT BL AL PLAS TRANS X 30' }),
        presentation({ ggremCode: 'c', consumerPrice: 35 }),
      ],
      'pharmacy',
    )

    expect(options.map((option) => option.key)).toEqual(['a', 'c'])
  })

  it('calcula o preço por comprimido', () => {
    const [option] = groupPackages([presentation({ consumerPrice: 30 })], 'pharmacy')

    expect(option?.perUnit).toBe(1)
    expect(option?.unitLabel).toBe('comprimido')
    expect(option?.showPerUnit).toBe(true)
  })

  it('calcula o preço por ml de formas líquidas', () => {
    const [option] = groupPackages(
      [presentation({ description: '50 MG/ML SOL OR CT FR VD AMB X 100 ML', consumerPrice: 20 })],
      'pharmacy',
    )

    expect(option?.perUnit).toBe(0.2)
    expect(option?.unitLabel).toBe('ml')
  })

  it('não exibe preço por unidade em embalagem com uma unidade', () => {
    const [option] = groupPackages(
      [presentation({ description: '1 G COM REV CT BL AL PLAS X 1' })],
      'pharmacy',
    )

    expect(option?.showPerUnit).toBe(false)
  })

  it('mantém a descrição original quando não consegue interpretá-la', () => {
    const [option] = groupPackages([presentation({ description: 'EQUIPO PARA INFUSAO' })], 'pharmacy')

    expect(option?.title).toBe('EQUIPO PARA INFUSAO')
    expect(option?.perUnit).toBeNull()
    expect(option?.showPerUnit).toBe(false)
  })

  describe('separação por tipo de embalagem', () => {
    const presentations = [
      presentation({ ggremCode: 'farmacia' }),
      presentation({ ggremCode: 'institucional', description: '50 MG COM REV CX X 500', institutional: true }),
      presentation({
        ggremCode: 'hospitalar',
        description: '50 MG COM REV CX X 1000',
        hospitalOnly: true,
        institutional: true,
        consumerPrice: null,
        factoryPrice: 400,
      }),
    ]

    it('lista na farmácia apenas as embalagens comuns', () => {
      expect(groupPackages(presentations, 'pharmacy').map((option) => option.key)).toEqual([
        'farmacia',
      ])
    })

    it('lista as embalagens institucionais separadamente', () => {
      expect(groupPackages(presentations, 'institutional').map((option) => option.key)).toEqual([
        'institucional',
      ])
    })

    it('usa o preço de fábrica nas embalagens hospitalares', () => {
      const [option] = groupPackages(presentations, 'hospital')

      expect(option?.key).toBe('hospitalar')
      expect(option?.price).toBe(400)
    })
  })
})
