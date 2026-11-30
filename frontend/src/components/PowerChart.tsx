import { useId } from 'react'
import { formatKw } from '../lib/format'

const WIDTH = 600
const HEIGHT = 160

/**
 * Courbe lissee (Catmull-Rom convertie en courbes de Bezier cubiques) passant par les points.
 * Exportee pour les tests.
 */
export function smoothPath(points: Array<[number, number]>): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M${points[0][0]},${points[0][1]}`
  let d = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return d
}

/** Pas "rond" (1, 2, 2,5, 5 x 10^n) pour environ `count` intervalles jusqu'a `max`. */
export function niceStep(max: number, count = 3): number {
  const raw = Math.max(max, 1e-6) / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? 10 * power
  return step
}

/**
 * Graphique de puissance (kW) en aire : ligne accent et remplissage pale, axe vertical en kW
 * (0 jusqu'au maximum observe avec une marge, graduations rondes) et axe horizontal en minutes
 * de charge simulee (1 s reelle = 1 min simulee avec le facteur x60).
 */
export function PowerChart({ points, times, origin }: {
  points: number[]
  /** instant de chaque mesure (ms) */
  times?: number[]
  /** debut de la charge (ms) : l'axe du temps part de 0 min a cet instant */
  origin?: number
}) {
  const gradientId = `power-fill-${useId().replace(/:/g, '')}`
  const max = Math.max(1, ...points)
  const yStep = niceStep(max * 1.15)
  const top = Math.ceil((max * 1.15) / yStep) * yStep
  const yTicks = Array.from({ length: Math.round(top / yStep) + 1 }, (_, i) => i * yStep)

  // abscisses en minutes simulees (secondes reelles depuis le debut de la charge)
  const timed = times != null && times.length === points.length && times.length > 0
  const start = timed ? (origin ?? times[0]) : 0
  const xs = points.map((_, i) => (timed ? Math.max(0, (times[i] - start) / 1000) : i))
  // l'axe part de 0 min, sauf si les premieres mesures ne sont plus gardees (fenetre glissante)
  const first = xs[0] != null && xs[0] > 2 ? xs[0] : 0
  const span = Math.max(1, (xs[xs.length - 1] ?? 1) - first)
  const xStep = niceStep(span, 3)
  const xTicks: number[] = []
  for (let tick = Math.ceil(first / xStep) * xStep; tick <= first + span + 1e-9; tick += xStep) xTicks.push(tick)

  const coords: Array<[number, number]> = points.map((value, i) => [
    ((xs[i] - first) / span) * WIDTH,
    HEIGHT - (value / top) * HEIGHT,
  ])
  const line = smoothPath(coords)
  const last = coords[coords.length - 1]
  const area = coords.length > 1 ? `${line} L${last[0].toFixed(1)},${HEIGHT} L${coords[0][0].toFixed(1)},${HEIGHT} Z` : ''
  const label = (value: number) => formatKw(value).replace(/,0$/, '')

  return (
    <figure className="chart" aria-label={`Puissance de charge, maximum ${formatKw(max)} kW`}>
      <div className="chart__y" aria-hidden>
        {yTicks.map((tick) => (
          <span key={tick} style={{ bottom: `${(tick / top) * 100}%` }}>
            {tick === top ? `${label(tick)} kW` : tick === 0 ? '0 kW' : label(tick)}
          </span>
        ))}
      </div>
      <div className="chart__plot">
        {yTicks.map((tick) => (
          <span key={tick} className="chart__grid" style={{ bottom: `${(tick / top) * 100}%` }} aria-hidden />
        ))}
        {points.length < 2 ? (
          <p className="chart__empty">Les mesures apparaîtront ici dans quelques secondes.</p>
        ) : (
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" role="img" aria-hidden>
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" className="chart__fill-top" />
                <stop offset="100%" className="chart__fill-bottom" />
              </linearGradient>
            </defs>
            <path className="chart__area" d={area} fill={`url(#${gradientId})`} />
            <path className="chart__line" d={line} fill="none" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </div>
      <div className="chart__x" aria-hidden>
        {points.length >= 2 &&
          xTicks.map((tick) => (
            <span key={tick} style={{ left: `${((tick - first) / span) * 100}%` }}>
              {Math.round(tick)} min
            </span>
          ))}
      </div>
    </figure>
  )
}
