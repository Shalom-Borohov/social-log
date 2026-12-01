import { fireEvent } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { dayButton, expectTitle, openCalendar, store } from '../helpers/calendar'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { buttonByLabel, visibleAll } from '../helpers/ionic'
import { aMeetup } from '../helpers/meetups'

const PREVIOUS_PAGE = '5 השבועות הקודמים'

const todayMarks = () => visibleAll('.calendar-day.is-today')

const monthName = (day: HTMLElement) => day.querySelector('.calendar-day-month')

describe('today on the calendar', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 10, 5, 10).getTime())

  it('marks today, and only today, before it has a meetup', async () => {
    await openCalendar()

    const today = await dayButton('יום חמישי 5.11')

    expect(today).toHaveAccessibleName('יום חמישי 5.11, היום, אין מפגשים')
    expect(todayMarks()).toEqual([today])
  })

  it('keeps the mark once today has a meetup', async () => {
    await store({ meetups: [aMeetup({ date: '2026-11-05', rating: 4 })] })
    await openCalendar()

    const today = await dayButton('יום חמישי 5.11')

    expect(today).toHaveAccessibleName('יום חמישי 5.11, היום, מעולה')
    expect(todayMarks()).toEqual([today])
  })

  it('marks no day on an earlier page', async () => {
    await openCalendar()

    fireEvent.click(await buttonByLabel(PREVIOUS_PAGE))
    await expectTitle('30.8–3.10')

    expect(todayMarks()).toEqual([])
  })
})

describe('month names on the calendar', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 10, 5, 10).getTime())

  it('names the month on the first day shown and on every 1st, without saying it aloud', async () => {
    await openCalendar()

    const firstShown = await dayButton('יום ראשון 4.10')

    expect(monthName(firstShown)).toHaveTextContent('אוק׳')
    expect(firstShown).toHaveAccessibleName('יום ראשון 4.10, אין מפגשים')
    expect(monthName(await dayButton('יום ראשון 1.11'))).toHaveTextContent('נוב׳')
    expect(monthName(await dayButton('יום שני 2.11'))).toBeNull()
    expect(monthName(await dayButton('יום שני 5.10'))).toBeNull()
  })

  it('names the months of an earlier page', async () => {
    await openCalendar()

    fireEvent.click(await buttonByLabel(PREVIOUS_PAGE))
    await expectTitle('30.8–3.10')

    expect(monthName(await dayButton('יום ראשון 30.8'))).toHaveTextContent('אוג׳')
    expect(monthName(await dayButton('יום שלישי 1.9'))).toHaveTextContent('ספט׳')
  })
})

describe('today on the 1st', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 11, 1, 10).getTime())

  it('shows the today mark and leaves out the month name that day', async () => {
    await openCalendar()

    const today = await dayButton('יום שלישי 1.12')

    expect(todayMarks()).toEqual([today])
    expect(monthName(today)).toBeNull()
    expect(monthName(await dayButton('יום ראשון 1.11'))).toHaveTextContent('נוב׳')
  })
})
