import { describe, expect, it } from 'vitest'
import { orbitLayout, type OrbitLayout } from '../../src/domain/orbitLayout'
import { crowd, IPHONE_SE_WIDTH, overlaps } from '../helpers/orbitGeometry'

const BASE_FONT_PX = 16

const DEFAULT_TEXT_TO_CIRCLE = 17 / 56

const ROUNDING_SLACK = 1e-9

const IPHONE_TEXT_SIZES_PX = [14, 15, 16, 17, 19, 21, 23, 28, 33, 40, 47, 53]

const SCREEN_WIDTHS = [320, 375, 390, 430]

const SWEEP_TIMEOUT_MS = 30_000

type Split = [number, number, number]

const SAMPLE_SPLITS: Split[] = [
  [2, 2, 2],
  [7, 0, 0],
  [5, 5, 5],
  [15, 0, 0],
  [0, 0, 15],
]

const atTextSize = (counts: Split, screenWidth: number, rootPx: number) => orbitLayout(crowd(counts), undefined, screenWidth, rootPx / BASE_FONT_PX)

const TOUCH_TARGET = 44

const DEFAULT_PERSON_SIZE = 56

const IPHONE_DEFAULT_ROOT_PX = 17

const CROWD_SHRINK_LIMIT = TOUCH_TARGET / DEFAULT_PERSON_SIZE

const smallestAllowed = (layout: OrbitLayout) => {
  const fullSize = DEFAULT_PERSON_SIZE * Math.max(1, (layout.orbitTextScale * BASE_FONT_PX) / IPHONE_DEFAULT_ROOT_PX)

  return Math.max(TOUCH_TARGET, Math.floor(fullSize * CROWD_SHRINK_LIMIT))
}

const nameToCircle =(layout: OrbitLayout) => (layout.personTextScale * BASE_FONT_PX) / layout.personSize

function problemsOf(layout: OrbitLayout, screenWidth: number, people: number): string[] {
  const found = overlaps(layout, screenWidth)
  const folded = layout.spots.reduce((sum, spot) => sum + (spot.kind === 'more' ? spot.count : 0), 0)
  const shown = layout.spots.filter((spot) => spot.kind === 'person').length

  if (shown + folded !== people) found.push('lost people')
  if (layout.personSize < smallestAllowed(layout)) found.push(`size ${layout.personSize}`)
  if (nameToCircle(layout) > DEFAULT_TEXT_TO_CIRCLE + ROUNDING_SLACK) found.push('name too big for its circle')

  return found
}

function allSplitsUpTo(total: number): Split[] {
  const splits: Split[] = []

  for (let inner = 0; inner <= total; inner++) {
    for (let middle = 0; inner + middle <= total; middle++) {
      for (let outer = 0; inner + middle + outer <= total; outer++) {
        splits.push([inner, middle, outer])
      }
    }
  }

  return splits
}

describe('orbit circles and the iPhone text size', () => {
  it('grows every circle with xxLarge text and keeps the name in its default proportion', () => {
    const layout = atTextSize([2, 2, 2], 390, 21)

    expect(layout.personSize).toBe(69)
    expect(nameToCircle(layout)).toBeCloseTo(DEFAULT_TEXT_TO_CIRCLE)
  })

  it('stops growing at the largest circle that fits, and the names with it', () => {
    const accessibility = atTextSize([2, 2, 2], 390, 28)
    const largest = atTextSize([2, 2, 2], 390, 53)

    expect(accessibility.personSize).toBe(69)
    expect(largest.personSize).toBe(69)
    expect(largest.orbitTextScale).toBe(21 / BASE_FONT_PX)
  })

  it('never makes the names smaller when the text size goes up', () => {
    const shrinking = SCREEN_WIDTHS.flatMap((screenWidth) =>
      IPHONE_TEXT_SIZES_PX.slice(1).flatMap((rootPx, sizeIndex) => {
        const before = atTextSize([2, 2, 2], screenWidth, IPHONE_TEXT_SIZES_PX[sizeIndex])
        const after = atTextSize([2, 2, 2], screenWidth, rootPx)

        return after.personTextScale < before.personTextScale ? [`${screenWidth}pt at ${rootPx}px`] : []
      }),
    )

    expect(shrinking).toEqual([])
  })

  it('keeps the same sizes whoever is in the orbit, so a new meetup never resizes it', () => {
    const sparse = atTextSize([0, 0, 1], 390, 53)
    const full = atTextSize([2, 2, 2], 390, 53)

    expect(sparse.personSize).toBe(full.personSize)
    expect(sparse.orbitTextScale).toBe(full.orbitTextScale)
  })

  it('never draws names below the default size when the text is just above it', () => {
    const layout = orbitLayout(crowd([2, 2, 2]), undefined, 320, 1.1)

    expect(layout.personTextScale).toBe(17 / BASE_FONT_PX)
  })

  it('keeps 56pt circles on the narrowest screen, where a bigger one has no room', () => {
    expect(atTextSize([2, 2, 2], 320, 28).personSize).toBe(56)
  })

  it('leaves circles at 56pt with smaller text, and the names shrink with it', () => {
    const layout = atTextSize([2, 2, 2], IPHONE_SE_WIDTH, 14)

    expect(layout.personSize).toBe(56)
    expect(layout.personTextScale).toBe(14 / BASE_FONT_PX)
  })

  it('folds a crowd sooner with large text instead of shrinking the names below four fifths', () => {
    const atDefault = atTextSize([7, 4, 4], 390, 17)
    const atLarge = atTextSize([7, 4, 4], 390, 21)

    expect(atDefault.spots.every((spot) => spot.kind === 'person')).toBe(true)
    expect(atDefault.personSize).toBe(45)
    expect(atLarge.spots.filter((spot) => spot.kind === 'person')).toHaveLength(10)
    expect(atLarge.personSize).toBe(56)
  })

  it(
    'keeps every split of up to 15 people whole and apart with xxLarge and the largest text',
    () => {
      const problems = [21, 53].flatMap((rootPx) =>
        allSplitsUpTo(15).flatMap((split) => {
          const found = problemsOf(atTextSize(split, IPHONE_SE_WIDTH, rootPx), IPHONE_SE_WIDTH, split[0] + split[1] + split[2])

          return found.length > 0 ? [`${rootPx}px ${split.join('/')}: ${found.join(', ')}`] : []
        }),
      )

      expect(problems).toEqual([])
    },
    SWEEP_TIMEOUT_MS,
  )

  it(
    'keeps names whole and circles on screen at every iPhone text size and width',
    () => {
      const problems = SCREEN_WIDTHS.flatMap((screenWidth) =>
        IPHONE_TEXT_SIZES_PX.flatMap((rootPx) =>
          SAMPLE_SPLITS.flatMap((split) => {
            const found = problemsOf(atTextSize(split, screenWidth, rootPx), screenWidth, split[0] + split[1] + split[2])

            return found.length > 0 ? [`${screenWidth}pt ${rootPx}px ${split.join('/')}: ${found.join(', ')}`] : []
          }),
        ),
      )

      expect(problems).toEqual([])
    },
    SWEEP_TIMEOUT_MS,
  )
})
