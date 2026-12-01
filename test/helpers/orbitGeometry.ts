import type { OrbitPerson, Ring } from '../../src/domain/orbit'
import type { OrbitLayout } from '../../src/domain/orbitLayout'
import { aPerson } from './meetups'

export const NARROWEST_FIELD = 319

const ME_RADIUS = 34

const LABEL_HALF_WIDTH = 25

const LABEL_HALF_HEIGHT = 11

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

function distanceToLabel(centre: Point, label: Point) {
  const nearestX = Math.max(label.x - LABEL_HALF_WIDTH, Math.min(centre.x, label.x + LABEL_HALF_WIDTH))
  const nearestY = Math.max(label.y - LABEL_HALF_HEIGHT, Math.min(centre.y, label.y + LABEL_HALF_HEIGHT))

  return Math.hypot(centre.x - nearestX, centre.y - nearestY)
}

export function overlaps(layout: OrbitLayout, field: number): string[] {
  const radius = layout.personSize / 2
  const centres = layout.spots.map((spot) => ({ ring: spot.kind === 'person' ? spot.entry.ring : spot.ring, ...toPoint(spot, field) }))
  const labels = RINGS.map((ring) => toPoint(layout.labels[ring], field))
  const ringRadii = RINGS.map((ring) => (layout.ringShares[ring] / FULL_SHARE) * (field / 2))
  const found: string[] = []

  centres.forEach((centre, index) => {
    if (Math.hypot(centre.x, centre.y) < ME_RADIUS + radius) found.push('me')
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
      if (Math.abs(label.y - other.y) < 2 * LABEL_HALF_HEIGHT && Math.abs(label.x - other.x) < 2 * LABEL_HALF_WIDTH) found.push('labels')
    })
  })

  return [...new Set(found)]
}
