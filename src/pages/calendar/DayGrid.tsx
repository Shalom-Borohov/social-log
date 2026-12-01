import { RatingDots } from '../../components/RatingDots'
import { FORMAT_COPY } from '../../copy/format'
import { MEETUP_COPY } from '../../copy/meetup'
import { carriesMonthName, type DayCell } from '../../domain/calendar'
import { dayLabel } from '../../domain/format'
import { parseIsoDate } from '../../domain/logicalDay'
import type { WeeksRange } from '../../domain/weeks'
import { CALENDAR_COPY } from './copy'

interface DayGridProps {
  range: WeeksRange
  cells: Map<string, DayCell>
  selectedDay: string | null
  onSelect: (date: string) => void
}

function dayCellLabel(date: string, { bestRating, count }: DayCell, today: boolean): string {
  const parts = [dayLabel(date)]

  if (today) {
    parts.push(MEETUP_COPY.today)
  }

  if (bestRating === null) {
    parts.push(CALENDAR_COPY.noMeetups)
  } else {
    parts.push(MEETUP_COPY.ratings[bestRating])
  }

  if (count > 1) {
    parts.push(CALENDAR_COPY.meetupCount(count))
  }

  return CALENDAR_COPY.dayCell(...parts)
}

function dayClassName({ bestRating, count }: DayCell, today: boolean, monthName: string | null): string {
  const classes = ['calendar-day', 'ion-activatable', 'ion-activatable-instant']

  if (today) {
    classes.push('is-today')
  }

  if (monthName !== null) {
    classes.push('has-month')
  }

  if (bestRating !== null) {
    classes.push('is-logged', `rating-${bestRating}`)
  }

  if (count > 1) {
    classes.push('has-count')
  }

  return classes.join(' ')
}

interface DayButtonProps {
  date: string
  cell: DayCell
  future: boolean
  today: boolean
  monthName: string | null
  selected: boolean
  onSelect: (date: string) => void
}

function DayButton({ date, cell, future, today, monthName, selected, onSelect }: DayButtonProps) {
  const { bestRating, count } = cell

  return (
    <button
      type="button"
      className={dayClassName(cell, today, monthName)}
      disabled={future}
      aria-pressed={selected}
      aria-label={dayCellLabel(date, cell, today)}
      onClick={() => onSelect(date)}
    >
      {monthName !== null && (
        <span className="calendar-day-month" aria-hidden="true">
          {monthName}
        </span>
      )}
      <span className="calendar-day-number">{parseIsoDate(date).getDate()}</span>
      {bestRating !== null && <RatingDots rating={bestRating} />}
      {count > 1 && (
        <span className="calendar-day-count" aria-hidden="true">
          {count}
        </span>
      )}
    </button>
  )
}

function monthNameOf(date: string, today: boolean, firstShownDay: string): string | null {
  if (today || !carriesMonthName(date, firstShownDay)) {
    return null
  }

  return CALENDAR_COPY.monthNames[parseIsoDate(date).getMonth()]
}

export function DayGrid({ range, cells, selectedDay, onSelect }: DayGridProps) {
  return (
    <>
      <div className="calendar-weekdays" aria-hidden="true">
        {FORMAT_COPY.weekdayLetters.map((letter) => (
          <span key={letter} className="calendar-weekday">
            {letter}
          </span>
        ))}
      </div>
      <div className="calendar-grid">
        {[...cells].map(([date, cell]) => {
          const today = range.isToday(date)

          return (
            <DayButton
              key={date}
              date={date}
              cell={cell}
              future={range.isFuture(date)}
              today={today}
              monthName={monthNameOf(date, today, range.from)}
              selected={date === selectedDay}
              onSelect={onSelect}
            />
          )
        })}
      </div>
    </>
  )
}
