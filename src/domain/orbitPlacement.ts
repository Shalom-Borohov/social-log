import type { Ring } from './orbit'

export const ME_DIAMETER = 68

const ME_RADIUS = ME_DIAMETER / 2

const CLEARANCE = 4

const BASE_DIAMETERS: Record<Ring, number> = { 0: 150, 1: 270, 2: 390 }

export const LABEL_SPOKE = -Math.PI / 2

const ROTATION_STEPS = 16

const RADIUS_STEP = 0.5

const CALM_TOLERANCE = 1

const FULL_TURN = 2 * Math.PI

export const RINGS: Ring[] = [0, 1, 2]

export interface Point {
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

export const byRing = <Item>(make: (ring: Ring) => Item): Record<Ring, Item> => ({ 0: make(0), 1: make(1), 2: make(2) })

export const pointAt = (radius: number, angle: number): Point => ({ x: radius * Math.cos(angle), y: radius * Math.sin(angle) })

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

export function place(slots: number[], geometry: Geometry): Placement | null {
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
