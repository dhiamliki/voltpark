import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { niceStep, PowerChart, smoothPath } from './PowerChart'

describe('PowerChart', () => {
  it('draws a smooth line and an area from sample points', () => {
    const { container } = render(<PowerChart points={[7.1, 7.4, 7.3, 7.4, 6.9, 7.2]} />)

    const line = container.querySelector('path.chart__line')
    const area = container.querySelector('path.chart__area')
    expect(line).not.toBeNull()
    expect(line?.getAttribute('d')).toMatch(/^M0\.0,[\d.]+ C/)
    // une courbe de Bezier par intervalle entre deux points
    expect(line?.getAttribute('d')?.match(/C/g)).toHaveLength(5)
    // l'aire referme la courbe jusqu'en bas du graphique
    expect(area?.getAttribute('d')).toMatch(/ Z$/)
    // axe vertical de 0 au maximum (avec une marge), graduations rondes
    expect(screen.getByText('0 kW')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(screen.getByText('10 kW')).toBeInTheDocument()
    // axe du temps en minutes simulees (un point par minute sans horodatage)
    expect(screen.getByText('0 min')).toBeInTheDocument()
  })

  it('shows a waiting message before two points are received', () => {
    const { container } = render(<PowerChart points={[7]} />)
    expect(container.querySelector('path')).toBeNull()
    expect(screen.getByText(/mesures apparaîtront/)).toBeInTheDocument()
  })

  it('time axis uses simulated minutes since the start of the charge', () => {
    const start = Date.parse('2026-11-30T10:00:00Z')
    // une mesure par seconde reelle = une minute simulee
    const times = Array.from({ length: 16 }, (_, i) => start + i * 1000)
    render(<PowerChart points={times.map(() => 40)} times={times} origin={start} />)
    expect(screen.getByText('0 min')).toBeInTheDocument()
    expect(screen.getByText('5 min')).toBeInTheDocument()
    expect(screen.getByText('15 min')).toBeInTheDocument()
  })

  it('niceStep picks round steps', () => {
    expect(niceStep(8.5)).toBe(5)
    expect(niceStep(57.5)).toBe(20)
    expect(niceStep(15)).toBe(5)
  })

  it('smoothPath goes through the first and last points', () => {
    const d = smoothPath([
      [0, 10],
      [50, 20],
      [100, 5],
    ])
    expect(d.startsWith('M0.0,10.0')).toBe(true)
    expect(d.endsWith('100.0,5.0')).toBe(true)
  })
})
