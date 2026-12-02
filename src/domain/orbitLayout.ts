import type { OrbitPerson, Ring } from './orbit'
import { byRing, LABEL_SPOKE, place, pointAt, RINGS, type Point } from './orbitPlacement'

const MAX_PERSON_SIZE = 56

const MIN_PERSON_SIZE = 44

const IPHONE_DEFAULT_TEXT_SCALE = 17 / 16

const NARROWEST_SCREEN = 320

const MAX_FIELD_SIZE = 420

const SCREEN_EDGE_GAP = 8

const MIN_SLOTS_ON_RING = 2

const REFERENCE_ORBIT = [MIN_SLOTS_ON_RING, MIN_SLOTS_ON_RING, MIN_SLOTS_ON_RING]

const SCALE_STEP = 1 / 16

const LABEL_HALF_WIDTH = 25

const LABEL_HALF_HEIGHT = 11

const FULL_SHARE = 100

const CENTRE_SHARE = FULL_SHARE / 2

export interface Position {
  left: number
  top: number
}

export type OrbitSpot = Position & ({ kind: 'person'; entry: OrbitPerson } | { kind: 'more'; ring: Ring; count: number })

export interface OrbitLayout {
  fieldSize: number
  personSize: number
  orbitTextScale: number
  personTextScale: number
  ringShares: Record<Ring, number>
  labels: Record<Ring, Position>
  spots: OrbitSpot[]
}

function circleRange(scale: number) {
  const largest = Math.round(MAX_PERSON_SIZE * Math.max(1, scale / IPHONE_DEFAULT_TEXT_SCALE))

  return { largest, smallest: Math.max(MIN_PERSON_SIZE, Math.round((largest * MIN_PERSON_SIZE) / MAX_PERSON_SIZE)) }
}

function fieldFor(screenWidth: number, personSize: number) {
  const screenMargin = personSize > MAX_PERSON_SIZE ? personSize + 2 * SCREEN_EDGE_GAP : MAX_PERSON_SIZE

  return Math.min(Math.max(screenWidth, NARROWEST_SCREEN) - screenMargin, MAX_FIELD_SIZE)
}

function fit(slots: number[], screenWidth: number, scale: number, smallestTried = circleRange(scale).smallest) {
  for (let size = circleRange(scale).largest; size >= smallestTried; size -= 1) {
    const fieldSize = fieldFor(screenWidth, size)

    const geometry = {
      size,
      labelHalfWidth: LABEL_HALF_WIDTH * scale,
      labelHalfHeight: LABEL_HALF_HEIGHT * scale,
      outer: fieldSize / 2,
    }

    const placement = place(slots, geometry)

    if (placement !== null) {
      return { size, fieldSize, placement }
    }
  }

  return null
}

function shownOnRing(people: OrbitPerson[], slots: number, overdueId: string | undefined): OrbitPerson[] {
  if (people.length <= slots) {
    return people
  }

  const kept = people.slice(0, slots - 1)
  const overdue = people.find(({ person }) => person.id === overdueId)

  if (overdue === undefined || kept.includes(overdue)) {
    return kept
  }

  return [...people.slice(0, slots - 2), overdue]
}

function largestFittingScale(slotFloor: number[], screenWidth: number, textScale: number) {
  let scale = textScale

  while (scale > IPHONE_DEFAULT_TEXT_SCALE && fit(REFERENCE_ORBIT, screenWidth, scale, circleRange(scale).largest) === null) {
    scale = Math.max(scale - SCALE_STEP, IPHONE_DEFAULT_TEXT_SCALE)
  }

  while (scale > 0 && fit(slotFloor, screenWidth, scale) === null) {
    scale = Math.max(scale - SCALE_STEP, 0)
  }

  return scale
}

function fullestFoldable(slots: number[], slotFloor: number[]): Ring {
  const foldable = RINGS.filter((ring) => slots[ring] > slotFloor[ring])

  return foldable.reduce((fullest, ring) => (slots[ring] > slots[fullest] ? ring : fullest))
}

export function orbitLayout(orbit: OrbitPerson[], overdueId: string | undefined, screenWidth: number, textScale: number): OrbitLayout {
  const people = byRing((ring) => orbit.filter((entry) => entry.ring === ring).sort((first, second) => first.daysSince - second.daysSince))
  const slots = RINGS.map((ring) => people[ring].length)
  const slotFloor = slots.map((count) => Math.min(count, MIN_SLOTS_ON_RING))
  const orbitTextScale = largestFittingScale(slotFloor, screenWidth, textScale)
  let fitted = fit(slots, screenWidth, orbitTextScale)

  while (fitted === null) {
    slots[fullestFoldable(slots, slotFloor)] -= 1
    fitted = fit(slots, screenWidth, orbitTextScale)
  }

  const { size, fieldSize, placement } = fitted

  const toShare = (point: Point): Position => ({
    left: CENTRE_SHARE + (FULL_SHARE * point.x) / fieldSize,
    top: CENTRE_SHARE - (FULL_SHARE * point.y) / fieldSize,
  })

  const spots = RINGS.flatMap((ring): OrbitSpot[] => {
    const shown = shownOnRing(people[ring], slots[ring], overdueId)
    const positionAt = (slot: number) => toShare(pointAt(placement.radii[ring], placement.angles[ring][slot]))
    const folded = people[ring].length - shown.length
    const personSpots = shown.map((entry, slot): OrbitSpot => ({ kind: 'person', entry, ...positionAt(slot) }))

    return folded === 0 ? personSpots : [...personSpots, { kind: 'more', ring, count: folded, ...positionAt(shown.length) }]
  })

  return {
    fieldSize,
    personSize: size,
    orbitTextScale,
    personTextScale: (size * Math.min(orbitTextScale, IPHONE_DEFAULT_TEXT_SCALE)) / MAX_PERSON_SIZE,
    ringShares: byRing((ring) => (FULL_SHARE * 2 * placement.radii[ring]) / fieldSize),
    labels: byRing((ring) => toShare(pointAt(placement.radii[ring], LABEL_SPOKE))),
    spots,
  }
}
