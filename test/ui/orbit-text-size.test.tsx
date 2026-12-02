import { act, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { store, TODAY_AT_TEN } from '../helpers/friends'
import { aMeetup, aPerson } from '../helpers/meetups'
import { renderAt } from '../helpers/renderAt'

const FRIENDS = '/tabs/friends'

const NOAM_THIS_WEEK = 'נועם, לפני 3 ימים'

const storeNoam = () =>
  store({ people: [aPerson({ id: 'noam', name: 'נועם' })], meetups: [aMeetup({ date: '2026-11-05', personIds: ['noam'] })] })

const setRootFontPx = (rootPx: number) => {
  document.documentElement.style.fontSize = `${rootPx}px`
}

describe('the orbit and the iPhone text size', () => {
  beforeEach(resetDb)
  afterEach(() => {
    document.documentElement.style.fontSize = ''
    vi.unstubAllGlobals()
  })
  freezeDate(TODAY_AT_TEN)

  it('draws bigger circles with xxLarge text', async () => {
    vi.stubGlobal('innerWidth', 390)
    setRootFontPx(21)
    await storeNoam()
    renderAt(FRIENDS)

    expect(await screen.findByRole('button', { name: NOAM_THIS_WEEK })).toHaveStyle({ width: '69px' })
  })

  it('draws the orbit again when the text size changes while it is open', async () => {
    const connectedObservers = new Set<() => void>()
    const textSizeChanged = () => connectedObservers.forEach((onResize) => onResize())

    vi.stubGlobal('innerWidth', 390)
    vi.stubGlobal(
      'ResizeObserver',
      class {
        onResize: () => void

        constructor(onResize: () => void) {
          this.onResize = onResize
        }

        observe() {
          connectedObservers.add(this.onResize)
        }

        disconnect() {
          connectedObservers.delete(this.onResize)
        }
      },
    )
    await storeNoam()
    renderAt(FRIENDS)

    expect(await screen.findByRole('button', { name: NOAM_THIS_WEEK })).toHaveStyle({ width: '56px' })
    await waitFor(() => expect(connectedObservers.size).toBeGreaterThan(0))
    setRootFontPx(21)
    act(() => textSizeChanged())

    expect(screen.getByRole('button', { name: NOAM_THIS_WEEK })).toHaveStyle({ width: '69px' })
  })
})
