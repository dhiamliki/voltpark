import { describe, expect, it } from 'vitest'
import type { Session } from '../api/voltpark'
import { chargerSummary } from './chargers'
import { chargerLabel } from './format'
import { chargeSeconds } from './stats'
import { stationCounts } from './status'

describe('bornes', () => {
  it('a charger is named by its number', () => {
    expect(chargerLabel('CP-460375-2')).toBe('Borne 2')
    expect(chargerSummary({ id: 'CP-460375-1', maxPowerKw: 50, connectorType: 'CCS' })).toBe('Borne 1 · 50 kW CCS')
    expect(chargerSummary({ id: 'CP-1-3', maxPowerKw: 7.4 })).toBe('Borne 3 · 7,4 kW Type 2')
  })

  it('station counts separate free, occupied and out of service chargers', () => {
    const counts = stationCounts({
      chargers: [{ status: 'AVAILABLE' }, { status: 'CHARGING' }, { status: 'OCCUPIED' }, { status: 'FAULTED' }],
    })
    expect(counts).toEqual({ total: 4, available: 1, occupied: 2, out: 1 })
  })

  it('a simulated session (with a transaction) is shown in simulated time, demo history in real time', () => {
    const base: Session = { startedAt: '2026-11-30T10:00:00Z', stoppedAt: '2026-11-30T10:01:00Z' }
    // une session simulee dure de sa premiere a sa derniere mesure, pas de sa creation a son arret
    const metered = { meteringStartedAt: '2026-11-30T10:00:20Z', meteringEndedAt: '2026-11-30T10:00:50Z' }
    expect(chargeSeconds({ ...base, ...metered, transactionId: 3 })).toBe(1800)
    expect(chargeSeconds({ ...base, transactionId: 3 })).toBeNull()
    expect(chargeSeconds({ ...base, transactionId: null })).toBe(60)
  })
})
