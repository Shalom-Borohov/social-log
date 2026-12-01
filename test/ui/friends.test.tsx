import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { store, TODAY_AT_TEN } from '../helpers/friends'
import { aMeetup, aPerson } from '../helpers/meetups'
import { currentPath, renderAt } from '../helpers/renderAt'

const FRIENDS = '/tabs/friends'

const noam = aPerson({ id: 'noam', name: 'נועם' })

const tamar = aPerson({ id: 'tamar', name: 'תמר' })

const hiddenDana = aPerson({ id: 'dana', name: 'דנה', hidden: true })

const neverMetOri = aPerson({ id: 'ori', name: 'אורי' })

const recentWithNoam = aMeetup({ date: '2026-11-05', personIds: ['noam', 'dana'] })

const tamarEveryMonth = [
  aMeetup({ date: '2026-05-10', personIds: ['tamar'], place: 'בפארק' }),
  aMeetup({ date: '2026-06-09', personIds: ['tamar'], place: 'בבית' }),
  aMeetup({ date: '2026-07-09', personIds: ['tamar'], place: 'בטיילת', laterPlaces: ['בים'] }),
]

const storeEveryone = () =>
  store({ people: [noam, tamar, hiddenDana, neverMetOri], meetups: [recentWithNoam, ...tamarEveryMonth] })

describe('the friends orbit', () => {
  beforeEach(resetDb)
  afterEach(() => vi.unstubAllGlobals())
  freezeDate(TODAY_AT_TEN)

  it('explains what the distance from the centre means', async () => {
    await storeEveryone()
    renderAt(FRIENDS)

    expect((await screen.findAllByText('מי קרוב אליך עכשיו')).length).toBeGreaterThan(0)
    expect(screen.getByText('ככל שעיגול רחוק יותר, עבר יותר זמן')).toBeInTheDocument()
    expect(await screen.findByText('השבוע')).toBeInTheDocument()
    expect(screen.getByText('החודש')).toBeInTheDocument()
    expect(screen.getByText('מזמן')).toBeInTheDocument()
    expect(screen.getByText('אני')).toBeInTheDocument()
  })

  it('shows everyone met and not hidden, each with how long ago', async () => {
    await storeEveryone()
    renderAt(FRIENDS)

    expect(await screen.findByRole('button', { name: 'נועם, לפני 3 ימים' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'תמר, לפני 4 חודשים' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^דנה/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^אורי/ })).not.toBeInTheDocument()
  })

  it('opens a friend’s page from their circle', async () => {
    await storeEveryone()
    renderAt(FRIENDS)

    fireEvent.click(await screen.findByRole('button', { name: 'נועם, לפני 3 ימים' }))

    await waitFor(() => expect(currentPath()).toBe('/tabs/friends/person/noam'))
  })

  it('opens the list of everyone', async () => {
    await storeEveryone()
    renderAt(FRIENDS)

    fireEvent.click(await screen.findByText('כולם'))

    await waitFor(() => expect(currentPath()).toBe('/tabs/friends/all'))
  })

  it('shows the first word over the rest of the name, so namesakes look different', async () => {
    const namesakes = [
      aPerson({ id: 'avigail-cohen', name: 'אביגיל כהן' }),
      aPerson({ id: 'avigail-levi', name: 'אביגיל לוי' }),
      noam,
      aPerson({ id: 'batsheva', name: 'בת שבע כהן' }),
      aPerson({ id: 'restored', name: 'רותם  גל' }),
    ]

    await store({ people: namesakes, meetups: [aMeetup({ date: '2026-11-05', personIds: namesakes.map(({ id }) => id) })] })
    renderAt(FRIENDS)

    const linesOf = async (name: string) =>
      Array.from((await screen.findByRole('button', { name })).querySelectorAll('.orbit-name'), (line) => line.textContent)

    expect(await linesOf('אביגיל כהן, לפני 3 ימים')).toEqual(['אביגיל', 'כהן'])
    expect(await linesOf('אביגיל לוי, לפני 3 ימים')).toEqual(['אביגיל', 'לוי'])
    expect(await linesOf('נועם, לפני 3 ימים')).toEqual(['נועם'])
    expect(await linesOf('בת שבע כהן, לפני 3 ימים')).toEqual(['בת', 'שבע כהן'])
    expect(await linesOf('רותם גל, לפני 3 ימים')).toEqual(['רותם', 'גל'])
  })

  it('on the narrowest iPhone, folds a crowd seen this week into one circle that opens the list of everyone', async () => {
    vi.stubGlobal('innerWidth', 375)
    const crowd = Array.from({ length: 15 }, (_, slot) => aPerson({ id: `friend-${slot}`, name: `חבר ${slot}` }))
    await store({ people: crowd, meetups: [aMeetup({ date: '2026-11-07', personIds: crowd.map(({ id }) => id) })] })
    renderAt(FRIENDS)

    const more = await screen.findByRole('button', { name: 'עוד 5 שראית השבוע, ברשימת כולם' })

    expect(more).toHaveTextContent('עוד 5')
    fireEvent.click(more)

    await waitFor(() => expect(currentPath()).toBe('/tabs/friends/all'))
  })

  it('lays the orbit out again when the window narrows', async () => {
    const crowd = Array.from({ length: 15 }, (_, slot) => aPerson({ id: `friend-${slot}`, name: `חבר ${slot}` }))
    await store({ people: crowd, meetups: [aMeetup({ date: '2026-11-07', personIds: crowd.map(({ id }) => id) })] })
    renderAt(FRIENDS)

    expect(await screen.findByRole('button', { name: /^חבר 14,/ })).toBeInTheDocument()
    vi.stubGlobal('innerWidth', 375)
    fireEvent(window, new Event('resize'))

    expect(await screen.findByRole('button', { name: 'עוד 5 שראית השבוע, ברשימת כולם' })).toBeInTheDocument()
  })

  it('nudges about the friend most overdue against your usual gap, with the last meetup', async () => {
    await storeEveryone()
    renderAt(FRIENDS)

    expect(await screen.findByText('לא ראית את תמר 4 חודשים')).toBeInTheDocument()
    expect(screen.getByText('פעם אחרונה: בטיילת ובים, יום חמישי 9.7')).toBeInTheDocument()
  })

  it('rings the overdue friend’s circle', async () => {
    await storeEveryone()
    renderAt(FRIENDS)

    expect(await screen.findByRole('button', { name: 'תמר, לפני 4 חודשים' })).toHaveClass('orbit-person-overdue')
    expect(screen.getByRole('button', { name: 'נועם, לפני 3 ימים' })).not.toHaveClass('orbit-person-overdue')
  })

  it('opens the overdue friend’s page from the nudge', async () => {
    await storeEveryone()
    renderAt(FRIENDS)

    fireEvent.click(await screen.findByText('לא ראית את תמר 4 חודשים'))

    await waitFor(() => expect(currentPath()).toBe('/tabs/friends/person/tamar'))
  })

  it('shows no nudge and no ring when no one is overdue', async () => {
    await store({ people: [noam], meetups: [recentWithNoam] })
    renderAt(FRIENDS)

    expect(await screen.findByRole('button', { name: 'נועם, לפני 3 ימים' })).not.toHaveClass('orbit-person-overdue')
    expect(screen.queryByText(/^לא ראית את/)).not.toBeInTheDocument()
  })

  it('says today for someone met today', async () => {
    await store({ people: [noam], meetups: [aMeetup({ date: '2026-11-08', personIds: ['noam'] })] })
    renderAt(FRIENDS)

    expect(await screen.findByRole('button', { name: 'נועם, היום' })).toBeInTheDocument()
  })

  it('says where friends will appear before the first meetup', async () => {
    await store({ people: [neverMetOri] })
    renderAt(FRIENDS)

    expect(await screen.findByText('כאן יופיעו החברים אחרי המפגש הראשון')).toBeInTheDocument()
    expect(screen.queryByText('אני')).not.toBeInTheDocument()
    expect(await screen.findByText('כולם')).toBeInTheDocument()
  })

  it('leaves out כולם while nobody is in the tab', async () => {
    renderAt(FRIENDS)

    expect(await screen.findByText('כאן יופיעו החברים אחרי המפגש הראשון')).toBeInTheDocument()
    expect(screen.queryByText('כולם')).not.toBeInTheDocument()
  })
})
