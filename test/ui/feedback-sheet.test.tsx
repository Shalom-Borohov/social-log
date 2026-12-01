import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetDb } from '../helpers/db'
import { ionField, ionInput } from '../helpers/ionic'
import { modalName } from '../helpers/overlays'
import { renderAt } from '../helpers/renderAt'

const REPORT = 'המפגש לא נשמר'
const OPENED_NOTE = 'אם GitHub לא נפתח, אפשר ללחוץ שוב או להעתיק את הטקסט.'
const TOO_LONG_NOTE = 'הדיווח ארוך מדי לקישור. ב-GitHub תופיע רק ההתחלה, ואת השאר אפשר להעתיק מכאן ולהדביק שם.'

const descriptionField = () => screen.findByLabelText('תיאור')

const expectSheetClosed = () => expect(screen.queryByLabelText('תיאור')).not.toBeInTheDocument()

const sheetCloses = () => waitFor(expectSheetClosed)

const sheetStaysOpen = () => expect(waitFor(expectSheetClosed, { timeout: 400 })).rejects.toThrow()

async function typeReport(report: string) {
  renderAt('/tabs/calendar/settings')
  fireEvent.click(await screen.findByText('דיווח על באג / הצעה'))
  ionInput(await ionField('תיאור'), report)
}

const openInGitHubButton = () => screen.findByText('פתיחה ב-GitHub')

const tapOpenInGitHub = async () => fireEvent.click(await openInGitHubButton())

const SIDE_OF_BUTTON = {
  above: Node.DOCUMENT_POSITION_PRECEDING,
  below: Node.DOCUMENT_POSITION_FOLLOWING,
} as const

async function statusRegion(side: keyof typeof SIDE_OF_BUTTON) {
  const sheet = (await descriptionField()).closest('ion-modal')

  if (!sheet) {
    throw new Error('no report sheet')
  }

  const button = screen.getByText('פתיחה ב-GitHub')

  const region = within(sheet)
    .getAllByRole('status')
    .find((status) => button.compareDocumentPosition(status) & SIDE_OF_BUTTON[side])

  if (!region) {
    throw new Error(`no status region ${side} the GitHub button`)
  }

  return region
}

describe('the report sheet', () => {
  beforeEach(resetDb)

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    { outcome: 'is blocked', opened: null },
    { outcome: 'opens', opened: window },
  ])('keeps the sheet and the text when GitHub $outcome', async ({ opened }) => {
    vi.spyOn(window, 'open').mockReturnValue(opened)

    await typeReport(REPORT)
    await tapOpenInGitHub()

    await sheetStaysOpen()
    expect(await descriptionField()).toHaveValue(REPORT)
  })

  it('offers ביטול before the tap, and סגירה with a note in the waiting status region below the button after it', async () => {
    vi.spyOn(window, 'open').mockReturnValue(null)

    await typeReport(REPORT)

    expect(await screen.findByText('ביטול')).toBeInTheDocument()
    expect(screen.queryByText('סגירה')).not.toBeInTheDocument()
    expect(await statusRegion('below')).toBeEmptyDOMElement()

    await tapOpenInGitHub()

    expect(await screen.findByText('סגירה')).toBeInTheDocument()
    expect(screen.queryByText('ביטול')).not.toBeInTheDocument()
    expect(await statusRegion('below')).toHaveTextContent(OPENED_NOTE)
    expect(await statusRegion('above')).not.toHaveTextContent(OPENED_NOTE)
  })

  it('says above the button that a long report will be cut, and stops saying so once it fits', async () => {
    await typeReport('כתבתי דיווח ארוך מאוד '.repeat(150))

    expect(await statusRegion('above')).toHaveTextContent(TOO_LONG_NOTE)

    ionInput(await ionField('תיאור'), REPORT)

    await waitFor(async () => expect(await statusRegion('above')).toBeEmptyDOMElement())
  })

  it('opens GitHub again on a second tap', async () => {
    const openWindow = vi.spyOn(window, 'open').mockReturnValue(null)

    await typeReport(REPORT)
    await tapOpenInGitHub()
    await tapOpenInGitHub()

    expect(openWindow).toHaveBeenCalledTimes(2)
  })

  it('closes on סגירה and starts empty when reopened', async () => {
    vi.spyOn(window, 'open').mockReturnValue(null)

    await typeReport(REPORT)
    await tapOpenInGitHub()
    fireEvent.click(await screen.findByText('סגירה'))
    await sheetCloses()

    fireEvent.click(await screen.findByText('דיווח על באג / הצעה'))

    expect(await descriptionField()).toHaveValue('')
    expect(await screen.findByText('ביטול')).toBeInTheDocument()
  })

  it('names the sheet דיווח for VoiceOver', async () => {
    renderAt('/tabs/calendar/settings')
    fireEvent.click(await screen.findByText('דיווח על באג / הצעה'))

    const field = await descriptionField()

    await waitFor(() => expect(modalName(field)).toBe('דיווח'))
    expect(field.closest('ion-modal')).not.toHaveAttribute('aria-label')
  })
})
