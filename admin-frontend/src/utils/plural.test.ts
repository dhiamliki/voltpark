import { describe, expect, it } from 'vitest'
import { counted, pluralize } from './plural'

describe('pluralize', () => {
  it('0 and 1 are singular, 2 and more are plural', () => {
    expect(counted(0, 'borne libre')).toBe('0 borne libre')
    expect(counted(1, 'borne libre')).toBe('1 borne libre')
    expect(counted(2, 'borne libre')).toBe('2 bornes libres')
  })

  it.each(['disponible', 'session', 'réservation', 'facture', 'conducteur'])('%s', (word) => {
    expect(counted(1, word)).toBe(`1 ${word}`)
    expect(counted(5, word)).toBe(`5 ${word}s`)
  })

  it('label alone', () => {
    expect(pluralize(0, 'Terminée')).toBe('Terminée')
    expect(pluralize(3, 'Compte bloqué')).toBe('Comptes bloqués')
  })
})
