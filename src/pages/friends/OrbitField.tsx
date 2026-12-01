import { useSyncExternalStore, type CSSProperties } from 'react'
import type { OrbitPerson, Ring } from '../../domain/orbit'
import { MAX_PERSON_SIZE, ME_DIAMETER, orbitLayout, type Position } from '../../domain/orbitLayout'
import { FRIENDS_COPY } from './copy'
import { agoLabel } from './sinceLabel'

const RINGS: Ring[] = [0, 1, 2]

const FIELD_MARGIN = 56

const MAX_FIELD = 420

const BASE_FONT_PX = 16

const LABEL_FONT_PX = 15

const NAME_LINE_BREAK = /\s+/

function nameLines(name: string): string[] {
  const [firstWord, ...restOfName] = name.trim().split(NAME_LINE_BREAK)

  return restOfName.length === 0 ? [firstWord] : [firstWord, restOfName.join(' ')]
}

function subscribeToResize(onResize: () => void) {
  window.addEventListener('resize', onResize)

  return () => window.removeEventListener('resize', onResize)
}

const windowWidth = () => window.innerWidth

const textScale = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize) / BASE_FONT_PX

const positionStyle = ({ left, top }: Position): CSSProperties => ({ left: `${left}%`, top: `${top}%` })

interface OrbitFieldProps {
  orbit: OrbitPerson[]
  overdueId: string | undefined
  onOpen: (personId: string) => void
  onOpenAll: () => void
}

export function OrbitField({ orbit, overdueId, onOpen, onOpenAll }: OrbitFieldProps) {
  const width = useSyncExternalStore(subscribeToResize, windowWidth)
  const layout = orbitLayout(orbit, overdueId, Math.min(width - FIELD_MARGIN, MAX_FIELD), textScale())
  const { personSize, ringShares, labels, spots } = layout

  const spotSize: CSSProperties = {
    width: `${personSize}px`,
    height: `${personSize}px`,
    fontSize: `calc(1rem * ${personSize / MAX_PERSON_SIZE})`,
  }

  return (
    <div className="orbit-field" style={{ width: `${layout.fieldSize}px` }}>
      {RINGS.map((ring) => (
        <div key={ring} className="orbit-ring" style={{ width: `${ringShares[ring]}%` }} aria-hidden="true" />
      ))}
      {RINGS.map((ring) => (
        <span
          key={ring}
          className="orbit-ring-label"
          style={{ ...positionStyle(labels[ring]), fontSize: `${LABEL_FONT_PX * layout.labelScale}px` }}
          aria-hidden="true"
        >
          {FRIENDS_COPY.ringLabels[ring]}
        </span>
      ))}
      <div className="orbit-me" style={{ width: `${ME_DIAMETER}px`, height: `${ME_DIAMETER}px` }} aria-hidden="true">
        {FRIENDS_COPY.me}
      </div>
      {spots.map((spot) =>
        spot.kind === 'person' ? (
          <button
            key={spot.entry.person.id}
            type="button"
            className={spot.entry.person.id === overdueId ? 'orbit-person orbit-person-overdue' : 'orbit-person'}
            style={{ ...positionStyle(spot), ...spotSize }}
            aria-label={FRIENDS_COPY.personWithSince(spot.entry.person.name, agoLabel(spot.entry.daysSince))}
            onClick={() => onOpen(spot.entry.person.id)}
          >
            {nameLines(spot.entry.person.name).map((line, lineIndex) => (
              <span key={lineIndex} className={lineIndex === 0 ? 'orbit-name' : 'orbit-name orbit-name-rest'}>
                {line}
              </span>
            ))}
          </button>
        ) : (
          <button
            key={`more-${spot.ring}`}
            type="button"
            className="orbit-person orbit-more"
            style={{ ...positionStyle(spot), ...spotSize }}
            aria-label={FRIENDS_COPY.moreLabel[spot.ring](spot.count)}
            onClick={onOpenAll}
          >
            <span className="orbit-name">{FRIENDS_COPY.more(spot.count)}</span>
          </button>
        ),
      )}
    </div>
  )
}
