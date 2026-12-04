/** Un point de la carte, en pixels au niveau de zoom courant. */
export interface PinPoint {
  id: number
  x: number
  y: number
}

/** Stations affichees ensemble ; `anchor` est celle dont les coordonnees reelles portent l'epingle. */
export interface PinGroup {
  anchor: PinPoint
  members: PinPoint[]
}

function groupOf(members: PinPoint[]): PinGroup {
  const cx = members.reduce((sum, p) => sum + p.x, 0) / members.length
  const cy = members.reduce((sum, p) => sum + p.y, 0) / members.length
  const distance = (p: PinPoint) => Math.hypot(p.x - cx, p.y - cy)
  return { members, anchor: members.reduce((best, p) => (distance(p) < distance(best) ? p : best)) }
}

/** Une epingle est plus haute que large : deux epingles l'une sur l'autre se recouvrent de plus loin. */
const HEIGHT_RATIO = 0.8
const gap = (a: PinPoint, b: PinPoint) => Math.hypot(a.x - b.x, (a.y - b.y) * HEIGHT_RATIO)

/**
 * Reunit les epingles qui se recouvrent vraiment (moins de `radius` px). Aucune epingle n'est deplacee :
 * un groupe est pose sur l'une de ses stations (la plus centrale), et se separe quand on zoome.
 */
export function groupPins(points: PinPoint[], radius: number): PinGroup[] {
  const groups = points.map((p) => groupOf([p]))
  for (;;) {
    let closest: { i: number; j: number; distance: number } | null = null
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const distance = gap(groups[i].anchor, groups[j].anchor)
        if (distance < radius && (!closest || distance < closest.distance)) closest = { i, j, distance }
      }
    }
    if (!closest) return groups
    const merged = groupOf([...groups[closest.i].members, ...groups[closest.j].members])
    groups.splice(closest.j, 1)
    groups[closest.i] = merged
  }
}
