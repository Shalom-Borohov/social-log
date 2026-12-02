import type { OrbitPerson, Ring } from '../../src/domain/orbit'
import type { OrbitLayout } from '../../src/domain/orbitLayout'
import { aPerson } from './meetups'

export const IPHONE_SE_WIDTH = 375

const ME_RADIUS = 34

const LABEL_HALF_WIDTH = 25

const LABEL_HALF_HEIGHT = 11

const DEFAULT_PERSON_SIZE = 56

const SCREEN_EDGE_GAP = 8

const ROUNDING_SLACK = 1e-6

const RINGS: Ring[] = [0, 1, 2]

const DAYS_ON_RING: Record<Ring, number> = { 0: 1, 1: 10, 2: 40 }

interface Point {
  x: number
  y: number
}

export function crowd(counts: [number, number, number]): OrbitPerson[] {
  return RINGS.flatMap((ring) =>
    Array.from({ length: counts[ring] }, (_, slot) => ({
      person: aPerson({ id: `ring${ring}-${slot}`, name: `ring${ring}-${slot}` }),
      daysSince: DAYS_ON_RING[ring] + slot,
      ring,
    })),
  )
}

const FULL_SHARE = 100

const CENTRE_SHARE = FULL_SHARE / 2

const toPoint = (share: { left: number; top: number }, field: number): Point => ({
  x: ((share.left - CENTRE_SHARE) / FULL_SHARE) * field,
  y: ((share.top - CENTRE_SHARE) / FULL_SHARE) * field,
})

const distance = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y)

export function overlaps(layout: OrbitLayout, screenWidth: number): string[] {
  const field = layout.fieldSize
  const radius = layout.personSize / 2
  const labelHalfWidth = LABEL_HALF_WIDTH * layout.orbitTextScale
  const labelHalfHeight = LABEL_HALF_HEIGHT * layout.orbitTextScale
  const edgeGap = layout.personSize > DEFAULT_PERSON_SIZE ? SCREEN_EDGE_GAP : 0
  const centres = layout.spots.map((spot) => ({ ring: spot.kind === 'person' ? spot.entry.ring : spot.ring, ...toPoint(spot, field) }))
  const labels = RINGS.map((ring) => toPoint(layout.labels[ring], field))
  const ringRadii = RINGS.map((ring) => (layout.ringShares[ring] / FULL_SHARE) * (field / 2))
  const found: string[] = []

  const distanceToLabel = (centre: Point, label: Point) => {
    const nearestX = Math.max(label.x - labelHalfWidth, Math.min(centre.x, label.x + labelHalfWidth))
    const nearestY = Math.max(label.y - labelHalfHeight, Math.min(centre.y, label.y + labelHalfHeight))

    return Math.hypot(centre.x - nearestX, centre.y - nearestY)
  }

  centres.forEach((centre, index) => {
    if (Math.hypot(centre.x, centre.y) < ME_RADIUS + radius) found.push('me')
    if (Math.abs(centre.x) + radius > screenWidth / 2 - edgeGap + ROUNDING_SLACK) found.push('off screen')
    centres.slice(index + 1).forEach((other) => {
      if (distance(centre, other) < layout.personSize) found.push('people')
    })
    labels.forEach((label) => {
      if (distanceToLabel(centre, label) < radius) found.push('label')
    })
    ringRadii.forEach((ringRadius, ring) => {
      if (ring !== centre.ring && Math.abs(Math.hypot(centre.x, centre.y) - ringRadius) < radius) found.push('other ring line')
    })
  })
  labels.forEach((label, index) => {
    labels.slice(index + 1).forEach((other) => {
      if (Math.abs(label.y - other.y) < 2 * labelHalfHeight && Math.abs(label.x - other.x) < 2 * labelHalfWidth) found.push('labels')
    })
  })

  return [...new Set(found)]
}
