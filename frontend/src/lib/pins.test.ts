import { describe, expect, it } from 'vitest'
import { groupPins } from './pins'

const points = [
  { id: 1, x: 100, y: 100 },
  { id: 2, x: 108, y: 104 },
  { id: 3, x: 112, y: 98 },
  { id: 4, x: 100, y: 180 },
]

describe('groupPins', () => {
  it('groups only overlapping pins, on the real position of one of them, and keeps every station', () => {
    const groups = groupPins(points, 26)
    expect(groups.map((g) => g.members.length).sort()).toEqual([1, 3])
    for (const group of groups) expect(points).toContainEqual(group.anchor)
    expect(groups.flatMap((g) => g.members.map((m) => m.id)).sort()).toEqual([1, 2, 3, 4])
  })

  it('gives every station its own pin at its real position once zoomed in', () => {
    const zoomed = points.map((p) => ({ ...p, x: p.x * 8, y: p.y * 8 }))
    expect(groupPins(zoomed, 26).map((g) => g.anchor)).toEqual(zoomed)
  })

  it('does not merge a spaced corridor into one badge', () => {
    const corridor = Array.from({ length: 8 }, (_, i) => ({ id: i, x: 50, y: i * 36 }))
    expect(groupPins(corridor, 26)).toHaveLength(8)
  })
})
