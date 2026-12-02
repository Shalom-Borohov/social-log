import { describe, expect, it } from 'vitest'
import { orbitLayout } from '../../src/domain/orbitLayout'
import { crowd, IPHONE_SE_WIDTH, overlaps } from '../helpers/orbitGeometry'

const layoutOf = (counts: [number, number, number], overdueId?: string) => orbitLayout(crowd(counts), overdueId, IPHONE_SE_WIDTH, 1)

describe('orbitLayout', () => {
  it('keeps seven people seen this week apart at full size on the narrowest iPhone', () => {
    const layout = layoutOf([7, 0, 0])

    expect(overlaps(layout, IPHONE_SE_WIDTH)).toEqual([])
    expect(layout.personSize).toBe(56)
    expect(layout.spots).toHaveLength(7)
  })

  it('keeps every split of up to 15 people apart, at 44pt or more, with at most 9 behind a fold', () => {
    const problems: string[] = []

    for (let inner = 0; inner <= 15; inner++) {
      for (let middle = 0; inner + middle <= 15; middle++) {
        for (let outer = 0; inner + middle + outer <= 15; outer++) {
          const layout = layoutOf([inner, middle, outer])
          const found = overlaps(layout, IPHONE_SE_WIDTH)
          const folds = layout.spots.flatMap((spot) => (spot.kind === 'more' ? [spot.count] : []))
          const people = layout.spots.filter((spot) => spot.kind === 'person').length

          if (layout.personSize < 44) found.push(`size ${layout.personSize}`)
          if (folds.some((count) => count > 9)) found.push(`fold of ${Math.max(...folds)}`)
          if (people + folds.reduce((sum, count) => sum + count, 0) !== inner + middle + outer) found.push('lost people')
          if (found.length > 0) problems.push(`${inner}/${middle}/${outer}: ${found.join(', ')}`)
        }
      }
    }

    expect(problems).toEqual([])
  })

  it('keeps small orbits at full size', () => {
    expect(layoutOf([2, 2, 2]).personSize).toBe(56)
  })

  it('folds the people seen longest ago on a crowded ring into one spot', () => {
    const layout = layoutOf([15, 0, 0])
    const shown = layout.spots.flatMap((spot) => (spot.kind === 'person' ? [spot.entry.person.id] : []))

    expect(shown).toEqual(['ring0-0', 'ring0-1', 'ring0-2', 'ring0-3', 'ring0-4', 'ring0-5', 'ring0-6', 'ring0-7', 'ring0-8', 'ring0-9'])
    expect(layout.spots.at(-1)).toMatchObject({ kind: 'more', ring: 0, count: 5 })
  })

  it('never folds the overdue person', () => {
    const shown = layoutOf([15, 0, 0], 'ring0-14').spots.flatMap((spot) => (spot.kind === 'person' ? [spot.entry.person.id] : []))

    expect(shown).toContain('ring0-14')
    expect(shown).not.toContain('ring0-9')
    expect(shown).toHaveLength(10)
  })

  it('still lays out a crowded orbit at the largest text size on a narrow, zoomed phone', () => {
    const layout = orbitLayout(crowd([12, 2, 1]), undefined, 320, 3.3)

    expect(layout.orbitTextScale).toBeLessThan(3.3)
    expect(layout.spots.every((spot) => Number.isFinite(spot.left) && Number.isFinite(spot.top))).toBe(true)
  })

  it('keeps the overdue person on a ring folded down to its last two spots', () => {
    const shown = orbitLayout(crowd([12, 2, 1]), 'ring0-11', 320, 3.3).spots.flatMap((spot) => (spot.kind === 'person' ? [spot.entry.person.id] : []))

    expect(shown).toContain('ring0-11')
  })

  it('stacks the ring labels on one line straight below the centre, inner ring first', () => {
    const { labels } = layoutOf([3, 3, 3])

    expect([labels[0].left, labels[1].left, labels[2].left]).toEqual([50, 50, 50])
    expect(labels[0].top).toBeGreaterThan(50)
    expect(labels[1].top).toBeGreaterThan(labels[0].top)
    expect(labels[2].top).toBeGreaterThan(labels[1].top)
  })

  it('places two people on a ring as mirror images across the vertical axis', () => {
    const [first, second] = layoutOf([2, 0, 0]).spots

    expect(first.top).toBeCloseTo(second.top)
    expect(first.left + second.left).toBeCloseTo(100)
  })
})
