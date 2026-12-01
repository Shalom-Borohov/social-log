import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../src/data/db'
import { saveChoices } from '../../src/data/savedChoices'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { fillRequiredSlots, tap } from '../helpers/log'
import { aPerson } from '../helpers/meetups'
import { actionSheetPresented, clickSheetButton, clickToastButton, toastPresented } from '../helpers/overlays'
import { renderAt } from '../helpers/renderAt'

const WINDOW_HEIGHT = 844

const KEYBOARD_HEIGHT = 300

const FIRST_LOAD_TIMEOUT_MS = 4000

const REMOVED_WALK = 'הפעילות „הליכה” הוסרה מהפעילויות השמורות'

const lastToast = () => {
  const shown = document.querySelectorAll('ion-toast')

  return shown[shown.length - 1]
}

function stubViewport() {
  const viewport = Object.assign(new EventTarget(), { height: WINDOW_HEIGHT, scale: 1 })
  vi.stubGlobal('innerHeight', WINDOW_HEIGHT)
  vi.stubGlobal('visualViewport', viewport)

  return viewport
}

function resize(viewport: ReturnType<typeof stubViewport>, height: number) {
  viewport.height = height
  viewport.dispatchEvent(new Event('resize'))
}

async function removeWalk() {
  renderAt('/log')
  await screen.findByRole('button', { name: 'תמר' }, { timeout: FIRST_LOAD_TIMEOUT_MS })
  await fillRequiredSlots({ people: ['תמר'], place: 'בטיילת', duration: 'שעה', rating: 'טוב' })
  const presented = toastPresented()
  await tap('עריכה')
  await tap('הסרה: הליכה')
  await presented
}

describe('where messages show', () => {
  beforeEach(async () => {
    await resetDb()
    await db.people.put(aPerson({ id: 'tamar', name: 'תמר' }))
  })
  freezeDate(new Date(2026, 10, 8, 10).getTime())

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('shows an undo message at the bottom, where a swipe down dismisses it', async () => {
    await removeWalk()

    expect(lastToast().position).toBe('bottom')
    expect(lastToast().swipeGesture).toBe('vertical')
  })

  it('shows a message at the top while the keyboard is up', async () => {
    resize(stubViewport(), WINDOW_HEIGHT - KEYBOARD_HEIGHT)

    await removeWalk()

    expect(lastToast().position).toBe('top')
  })

  it('stays at the bottom while the page is only zoomed in', async () => {
    const viewport = stubViewport()
    viewport.scale = 2
    resize(viewport, WINDOW_HEIGHT / 2)

    await removeWalk()

    expect(lastToast().position).toBe('bottom')
  })

  it('moves a showing message to the top when the keyboard opens, and its ביטול still works', async () => {
    const viewport = stubViewport()
    await removeWalk()

    const presented = toastPresented()
    resize(viewport, WINDOW_HEIGHT - KEYBOARD_HEIGHT)
    await presented

    await waitFor(() => expect(document.querySelectorAll('ion-toast')).toHaveLength(1))
    expect(lastToast().position).toBe('top')
    expect(lastToast().message).toBe(REMOVED_WALK)

    clickToastButton('ביטול')

    expect(await screen.findByRole('button', { name: 'הסרה: הליכה' })).toBeInTheDocument()
  })

  it('lets messages cover המשך on מי, so the chips being edited stay clear', async () => {
    renderAt('/log')

    expect(await screen.findByRole('button', { name: 'המשך' })).not.toHaveAttribute('data-toast-anchor')
  })

  it('lets messages cover שמירה on the last step, so the activities being edited stay clear', async () => {
    renderAt('/log')
    await fillRequiredSlots({ people: ['תמר'], place: 'בטיילת', duration: 'שעה', rating: 'טוב' })

    expect(document.querySelector('[data-toast-anchor]')).toBeNull()
  })

  it('anchors a message on a tab page above the tab bar', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 760, 390, 70))
    await saveChoices('place', ['בים'])
    renderAt('/tabs/calendar/settings')
    const sheet = actionSheetPresented()
    fireEvent.click(await screen.findByText('בים', { selector: 'ion-item ion-label' }, { timeout: FIRST_LOAD_TIMEOUT_MS }))
    await sheet
    const presented = toastPresented()
    clickSheetButton('מחיקה')
    await presented

    expect(lastToast().positionAnchor).toBe(document.querySelector('ion-tab-bar'))
  })
})
