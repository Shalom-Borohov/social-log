import type { OrbitPerson, Ring } from './orbit'

export const MAX_PERSON_SIZE = 56

const MIN_PERSON_SIZE = 44

export const ME_DIAMETER = 68

const ME_RADIUS = ME_DIAMETER / 2

const MIN_FIELD_SIZE = 264

const MIN_SLOTS_ON_RING = 2

const LABEL_SCALE_STEP = 1 / 16

const LABEL_HALF_WIDTH = 25

const LABEL_HALF_HEIGHT = 11

const CLEARANCE = 4

const BASE_DIAMETERS: Record<Ring, number> = { 0: 150, 1: 270, 2: 390 }

const LABEL_SPOKE = -Math.PI / 2

const ROTATION_STEPS = 16

const RADIUS_STEP = 0.5

const CALM_TOLERANCE = 1

const FULL_TURN = 2 * Math.PI

const FULL_SHARE = 100

const CENTRE_SHARE = FULL_SHARE / 2

const RINGS: Ring[] = [0, 1, 2]

export interface Position {
  left: number
  top: number
}

export type OrbitSpot = Position & ({ kind: 'person'; entry: OrbitPerson } | { kind: 'more'; ring: Ring; count: number })

export interface OrbitLayout {
  fieldSize: number
  personSize: number
  labelScale: number
  ringShares: Record<Ring, number>
  labels: Record<Ring, Position>
  spots: OrbitSpot[]
}

interface Point {
  x: number
  y: number
}

interface Geometry {
  size: number
  labelHalfWidth: number
  labelHalfHeight: number
  outer: number
}

interface Placement {
  radii: Record<Ring, number>
  angles: Record<Ring, number[]>
}

const byRing = <Item>(make: (ring: Ring) => Item): Record<Ring, Item> => ({ 0: make(0), 1: make(1), 2: make(2) })

const pointAt = (radius: number, angle: number): Point => ({ x: radius * Math.cos(angle), y: radius * Math.sin(angle) })

const slotStep = (count: number, reserve: number) => (FULL_TURN - 2 * reserve) / count

function labelReserve(radius: number, geometry: Geometry): number | null {
  const reach = (geometry.labelHalfWidth + geometry.size / 2 + CLEARANCE) / (2 * radius)

  return reach >= 1 ? null : 2 * Math.asin(reach)
}

function ringFits(count: number, radius: number, geometry: Geometry): boolean {
  if (count === 0) {
    return true
  }

  const reserve = labelReserve(radius, geometry)

  if (reserve === null) {
    return false
  }

  return count === 1 || 2 * radius * Math.sin(slotStep(count, reserve) / 2) >= geometry.size + CLEARANCE
}

function ringRadii(slots: number[], geometry: Geometry): Record<Ring, number> | null {
  const thickness = (count: number) => (count > 0 ? geometry.size / 2 : geometry.labelHalfHeight)
  const radii: number[] = []
  let floor = ME_RADIUS + thickness(slots[0]) + CLEARANCE

  for (const ring of RINGS) {
    let radius = Math.max((BASE_DIAMETERS[ring] / BASE_DIAMETERS[2]) * geometry.outer, floor)

    while (radius <= geometry.outer && !ringFits(slots[ring], radius, geometry)) {
      radius += RADIUS_STEP
    }

    if (radius > geometry.outer) {
      return null
    }

    radii.push(ring === 2 ? geometry.outer : radius)
    const eitherHasPeople = slots[ring] > 0 || (ring < 2 && slots[ring + 1] > 0)
    floor = radius + Math.max(eitherHasPeople ? geometry.size / 2 : 0, 2 * geometry.labelHalfHeight) + CLEARANCE
  }

  return byRing((ring) => radii[ring])
}

function labelClearance(centre: Point, label: Point, geometry: Geometry) {
  const nearestX = Math.max(label.x - geometry.labelHalfWidth, Math.min(centre.x, label.x + geometry.labelHalfWidth))
  const nearestY = Math.max(label.y - geometry.labelHalfHeight, Math.min(centre.y, label.y + geometry.labelHalfHeight))

  return Math.hypot(centre.x - nearestX, centre.y - nearestY) - geometry.size / 2
}

function clearanceOf(centres: Point[], placed: Point[], labels: Point[], geometry: Geometry) {
  let clearance = Infinity

  for (const centre of centres) {
    for (const other of placed) {
      clearance = Math.min(clearance, Math.hypot(centre.x - other.x, centre.y - other.y) - geometry.size)
    }

    for (const label of labels) {
      clearance = Math.min(clearance, labelClearance(centre, label, geometry))
    }
  }

  return clearance
}

function rotateRing(count: number, radius: number, placed: Point[], labels: Point[], geometry: Geometry): number[] | null {
  const reserve = labelReserve(radius, geometry)

  if (reserve === null) {
    return null
  }

  const step = slotStep(count, reserve)

  const candidates = Array.from({ length: ROTATION_STEPS + 1 }, (_, shiftIndex) => {
    const shift = -step / 2 + (shiftIndex * step) / ROTATION_STEPS
    const angles = Array.from({ length: count }, (_, slot) => LABEL_SPOKE + reserve + step / 2 + slot * step + shift)
    const centres = angles.map((angle) => pointAt(radius, angle))

    return { shift, angles, clearance: clearanceOf(centres, placed, labels, geometry) }
  })

  const best = Math.max(...candidates.map(({ clearance }) => clearance))

  if (best < CLEARANCE) {
    return null
  }

  const calmest = candidates
    .filter(({ clearance }) => clearance >= best - CALM_TOLERANCE)
    .reduce((kept, candidate) => (Math.abs(candidate.shift) < Math.abs(kept.shift) ? candidate : kept))

  return calmest.angles
}

function place(slots: number[], geometry: Geometry): Placement | null {
  const radii = ringRadii(slots, geometry)

  if (radii === null) {
    return null
  }

  const labels = RINGS.map((ring) => pointAt(radii[ring], LABEL_SPOKE))
  const placed: Point[] = []
  const angles: number[][] = []

  for (const ring of RINGS) {
    const ringAngles = slots[ring] === 0 ? [] : rotateRing(slots[ring], radii[ring], placed, labels, geometry)

    if (ringAngles === null) {
      return null
    }

    angles.push(ringAngles)
    placed.push(...ringAngles.map((angle) => pointAt(radii[ring], angle)))
  }

  return { radii, angles: byRing((ring) => angles[ring]) }
}

function fit(slots: number[], fieldSize: number, textScale: number) {
  for (let size = MAX_PERSON_SIZE; size >= MIN_PERSON_SIZE; size -= 1) {
    const geometry = {
      size,
      labelHalfWidth: LABEL_HALF_WIDTH * textScale,
      labelHalfHeight: LABEL_HALF_HEIGHT * textScale,
      outer: fieldSize / 2,
    }

    const placement = place(slots, geometry)

    if (placement !== null) {
      return { size, placement }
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

function largestFittingLabelScale(slotFloor: number[], fieldSize: number, textScale: number) {
  let labelScale = textScale

  while (labelScale > 0 && fit(slotFloor, fieldSize, labelScale) === null) {
    labelScale = Math.max(labelScale - LABEL_SCALE_STEP, 0)
  }

  return labelScale
}

function fullestFoldable(slots: number[], slotFloor: number[]): Ring {
  const foldable = RINGS.filter((ring) => slots[ring] > slotFloor[ring])

  return foldable.reduce((fullest, ring) => (slots[ring] > slots[fullest] ? ring : fullest))
}

export function orbitLayout(orbit: OrbitPerson[], overdueId: string | undefined, screenFieldSize: number, textScale: number): OrbitLayout {
  const fieldSize = Math.max(screenFieldSize, MIN_FIELD_SIZE)
  const people = byRing((ring) => orbit.filter((entry) => entry.ring === ring).sort((first, second) => first.daysSince - second.daysSince))
  const slots = RINGS.map((ring) => people[ring].length)
  const slotFloor = slots.map((count) => Math.min(count, MIN_SLOTS_ON_RING))
  const labelScale = largestFittingLabelScale(slotFloor, fieldSize, textScale)
  let fitted = fit(slots, fieldSize, labelScale)

  while (fitted === null) {
    slots[fullestFoldable(slots, slotFloor)] -= 1
    fitted = fit(slots, fieldSize, labelScale)
  }

  const { size, placement } = fitted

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
    labelScale,
    ringShares: byRing((ring) => (FULL_SHARE * 2 * placement.radii[ring]) / fieldSize),
    labels: byRing((ring) => toShare(pointAt(placement.radii[ring], LABEL_SPOKE))),
    spots,
  }
}
