import { describe, expect, it } from 'vitest'

import { describePresentation } from './presentation'

describe('describePresentation', () => {
  describe('formas contáveis', () => {
    it('traduz comprimido revestido com dosagem e quantidade', () => {
      expect(describePresentation('50 MG COM REV CT BL AL PLAS OPC X 30')).toEqual({
        content: '30 comprimidos revestidos',
        strength: '50 mg',
        milligrams: 50,
        units: { count: 30, name: 'comprimido' },
        measure: null,
        release: 'normal',
      })
    })

    it('reconhece a forma mais específica antes da genérica', () => {
      expect(describePresentation('100 MG COM EFEV CT TB PLAS X 10')?.content).toBe(
        '10 comprimidos efervescentes',
      )
      expect(describePresentation('500 MG COM CT BL AL PLAS INC X 20')?.content).toBe(
        '20 comprimidos',
      )
    })

    it('separa número e unidade quando a fonte escreve junto', () => {
      const readable = describePresentation('500MG COM CT BL AL PLAS INC X 20')

      expect(readable?.strength).toBe('500 mg')
      expect(readable?.milligrams).toBe(500)
    })

    it('aceita texto em minúsculas e com espaços repetidos', () => {
      expect(describePresentation('50mg  com rev ct bl x 30')?.content).toBe(
        '30 comprimidos revestidos',
      )
    })

    it('usa o singular para uma unidade', () => {
      expect(describePresentation('1 G COM REV CT BL AL PLAS X 1')?.content).toBe(
        '1 comprimido revestido',
      )
    })

    it('converte gramas em miligramas', () => {
      expect(describePresentation('1 G COM REV CT BL AL PLAS TRANS X 8')?.milligrams).toBe(1000)
    })

    it('lê dosagem com vírgula decimal', () => {
      const readable = describePresentation('0,5 MG COM CT BL AL AL X 30')

      expect(readable?.strength).toBe('0,5 mg')
      expect(readable?.milligrams).toBe(0.5)
    })

    it('não calcula miligramas de associações', () => {
      const readable = describePresentation('50 MG + 12,5 MG COM REV CT BL AL PLAS X 30')

      expect(readable?.strength).toBe('50 mg + 12,5 mg')
      expect(readable?.milligrams).toBeNull()
    })

    it('descreve só a forma quando a quantidade não é informada', () => {
      const readable = describePresentation('COM CT BL AL PLAS')

      expect(readable?.content).toBe('Comprimidos')
      expect(readable?.units).toBeNull()
    })
  })

  describe('liberação modificada', () => {
    it('identifica liberação prolongada', () => {
      const readable = describePresentation('500 MG COM REV LIB PROL CT BL AL PLAS OPC X 30')

      expect(readable?.release).toBe('prolonged')
      expect(readable?.content).toBe('30 comprimidos revestidos de liberação prolongada')
    })

    it('identifica liberação retardada', () => {
      const readable = describePresentation('20 MG COM REV LIB RETARD CT BL AL AL X 28')

      expect(readable?.release).toBe('delayed')
      expect(readable?.content).toBe('28 comprimidos revestidos de liberação retardada')
    })
  })

  describe('formas medidas', () => {
    it('traduz solução oral em frasco', () => {
      expect(describePresentation('50 MG/ML SOL OR CT FR VD AMB X 20 ML')).toEqual({
        content: 'Solução oral, frasco de 20 ml',
        strength: '50 mg/ml',
        milligrams: null,
        units: null,
        measure: { amount: 20, unit: 'ml' },
        release: 'normal',
      })
    })

    it('identifica solução oral em gotas', () => {
      expect(
        describePresentation('500 MG/ML SOL OR GOT CT FR PLAS OPC GOT X 20 ML')?.content,
      ).toBe('Solução oral em gotas, frasco de 20 ml')
    })

    it('normaliza espaços ao redor da barra', () => {
      expect(describePresentation('50 MG / ML SOL OR CT FR VD AMB X 20 ML')?.strength).toBe(
        '50 mg/ml',
      )
    })

    it('multiplica o volume pela quantidade de ampolas', () => {
      const readable = describePresentation('10 MG/ML SOL INJ CT 5 AMP VD AMB X 2 ML')

      expect(readable?.content).toBe('Solução injetável, 5 ampolas de 2 ml')
      expect(readable?.measure).toEqual({ amount: 10, unit: 'ml' })
    })

    it('usa o plural de frasco-ampola', () => {
      expect(describePresentation('1 G PO LIOF SOL INJ CT 10 FA VD INC X 5 ML')?.content).toBe(
        'Pó para solução injetável, 10 frascos-ampola de 5 ml',
      )
    })

    it('converte litros em mililitros e exibe o litro em maiúscula', () => {
      const readable = describePresentation('9 MG/ML SOL INJ CX 1 FR PLAS X 1 L')

      expect(readable?.content).toBe('Solução injetável, frasco de 1 L')
      expect(readable?.measure).toEqual({ amount: 1000, unit: 'ml' })
    })

    it('mede cremes e pomadas em gramas', () => {
      const readable = describePresentation('10 MG/G CREM DERM CT BG AL X 30 G')

      expect(readable?.content).toBe('Creme, bisnaga de 30 g')
      expect(readable?.measure).toEqual({ amount: 30, unit: 'g' })
    })
  })

  it('retorna null quando a forma farmacêutica não é reconhecida', () => {
    expect(describePresentation('EQUIPO PARA INFUSAO')).toBeNull()
  })
})
