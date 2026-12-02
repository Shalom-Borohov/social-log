import { useCallback, useRef, useSyncExternalStore, type CSSProperties, type RefObject } from 'react'
import type { OrbitPerson, Ring } from '../../domain/orbit'
import { orbitLayout, type Position } from '../../domain/orbitLayout'
import { ME_DIAMETER } from '../../domain/orbitPlacement'
import { FRIENDS_COPY } from './copy'
import { agoLabel } from './sinceLabel'

const RINGS: Ring[] = [0, 1, 2]

const BASE_FONT_PX = 16

const LABEL_FONT_PX = 15

const ME_FONT_PX = 18

const DEFAULT_PERSON_SIZE = 56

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

const ignoreTextSizeChanges = () => {}

function useTextScale(textProbe: RefObject<HTMLSpanElement | null>) {
  const subscribeToTextSize = useCallback(
    (onTextSizeChange: () => void) => {
      if (!('ResizeObserver' in window) || textProbe.current === null) {
        return ignoreTextSizeChanges
      }

      const observer = new ResizeObserver(onTextSizeChange)
      observer.observe(textProbe.current)

      return () => observer.disconnect()
    },
    [textProbe],
  )

  return useSyncExternalStore(subscribeToTextSize, textScale)
}

const positionStyle = ({ left, top }: Position): CSSProperties => ({ left: `${left}%`, top: `${top}%` })

interface OrbitFieldProps {
  orbit: OrbitPerson[]
  overdueId: string | undefined
  onOpen: (personId: string) => void
  onOpenAll: () => void
}

export function OrbitField({ orbit, overdueId, onOpen, onOpenAll }: OrbitFieldProps) {
  const textProbe = useRef<HTMLSpanElement>(null)
  const width = useSyncExternalStore(subscribeToResize, windowWidth)
  const layout = orbitLayout(orbit, overdueId, width, useTextScale(textProbe))
  const { personSize, orbitTextScale, ringShares, labels, spots } = layout

  const spotSize: CSSProperties = {
    width: `${personSize}px`,
    height: `${personSize}px`,
    fontSize: `${BASE_FONT_PX * layout.personTextScale}px`,
  }

  const fieldStyle: CSSProperties & { '--orbit-circle-growth': string } = {
    width: `${layout.fieldSize}px`,
    '--orbit-circle-growth': `${Math.max(personSize - DEFAULT_PERSON_SIZE, 0) / 2}px`,
  }

  return (
    <div className="orbit-field" style={fieldStyle}>
      <span ref={textProbe} className="orbit-text-probe" aria-hidden="true" />
      {RINGS.map((ring) => (
        <div key={ring} className="orbit-ring" style={{ width: `${ringShares[ring]}%` }} aria-hidden="true" />
      ))}
      {RINGS.map((ring) => (
        <span
          key={ring}
          className="orbit-ring-label"
          style={{ ...positionStyle(labels[ring]), fontSize: `${LABEL_FONT_PX * orbitTextScale}px` }}
          aria-hidden="true"
        >
          {FRIENDS_COPY.ringLabels[ring]}
        </span>
      ))}
      <div className="orbit-me" style={{ width: `${ME_DIAMETER}px`, height: `${ME_DIAMETER}px`, fontSize: `${ME_FONT_PX * orbitTextScale}px` }} aria-hidden="true">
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
