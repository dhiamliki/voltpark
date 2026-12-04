import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PowerChart } from '../components/PowerChart'
import { formatRemaining } from './format'
import { chargeSeconds, meteredSeconds, remainingSeconds } from './stats'

/** Mesures d'une charge : une par seconde environ (x60), apres 35 s d'attente du demarrage. */
const createdAt = Date.parse('2026-12-04T08:00:00Z')
const firstAt = createdAt + 35_000
let energyKwh = 0
const readings = Array.from({ length: 27 }, (_, i) => {
  const powerKw = 20.8 + Math.sin(i) * 0.6
  if (i > 0) energyKwh += (powerKw * 1.01 * 60) / 3600
  return { timestamp: new Date(firstAt + i * 1010).toISOString(), startedAt: new Date(firstAt).toISOString(), powerKw, energyKwh }
})
const last = readings[readings.length - 1]
const averageKw = readings.reduce((sum, r) => sum + r.powerKw, 0) / readings.length

/** L'ecart relatif entre l'energie mesuree et puissance moyenne x duree. */
const gap = (seconds: number | null) => Math.abs((averageKw * (seconds ?? 0)) / 3600 - last.energyKwh) / last.energyKwh

describe('energy = average power x duration', () => {
  it('in the live view', () => {
    expect(gap(meteredSeconds(last.startedAt, last.timestamp))).toBeLessThan(0.03)
    // l'ancien calcul (depuis la creation de la session) s'en ecartait de plus du double
    expect(gap(meteredSeconds(new Date(createdAt).toISOString(), last.timestamp))).toBeGreaterThan(1)
  })

  it('on the receipt and in the history', () => {
    const seconds = chargeSeconds({
      transactionId: 7,
      startedAt: new Date(createdAt).toISOString(),
      stoppedAt: new Date(firstAt + 30_000).toISOString(),
      meteringStartedAt: last.startedAt,
      meteringEndedAt: last.timestamp,
    })
    expect(gap(seconds)).toBeLessThan(0.03)
  })

  it('on the time axis of the power chart, which starts at the first reading and ends at the duration', () => {
    render(<PowerChart points={readings.map((r) => r.powerKw)} times={readings.map((r) => Date.parse(r.timestamp))} origin={firstAt} />)
    expect(screen.getByText('0 min')).toBeInTheDocument()
    expect(screen.getByText('20 min')).toBeInTheDocument()
    expect(screen.queryByText('30 min')).not.toBeInTheDocument()
  })
})

describe('remaining time', () => {
  // batterie de 60 kWh partie de 30,4 % ; le niveau recu est arrondi au % inferieur, comme celui de la borne
  const soc = (kwh: number) => 30.4 + (kwh / 60) * 100
  const socs = readings.map((r) => Math.floor(soc(r.energyKwh)))
  const times = readings.map((r) => Date.parse(r.timestamp))

  it('is in simulated time and agrees with the power and the energy left', () => {
    const energyLeft = ((100 - soc(last.energyKwh)) / 100) * 60
    const expected = (energyLeft / averageKw) * 3600
    const remaining = remainingSeconds(socs, times) ?? 0
    expect(Math.abs(remaining - expected) / expected).toBeLessThan(0.1)
    // duree deja passee + temps restant = duree d'une charge complete a cette puissance
    const total = (meteredSeconds(last.startedAt, last.timestamp) ?? 0) + remaining
    const full = (((100 - 30.4) / 100) * 60 * 3600) / averageKw
    expect(Math.abs(total - full) / full).toBeLessThan(0.1)
  })

  it('waits for two level changes, and is zero when the battery is full', () => {
    expect(remainingSeconds([], [])).toBeNull()
    expect(remainingSeconds([40, 40, 41, 41], [0, 1000, 2000, 3000])).toBeNull()
    expect(remainingSeconds([99, 100], [0, 1000])).toBe(0)
  })

  it('is written in minutes, then in hours', () => {
    expect(formatRemaining(46 * 60)).toBe('~ 46 min')
    expect(formatRemaining(106 * 60)).toBe('~ 1 h 46')
  })
})
