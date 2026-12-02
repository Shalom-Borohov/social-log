import { afterEach, describe, expect, it, vi } from 'vitest'
import { bottomToastAnchor, keyboardIsUp } from '../../src/hooks/toastAnchor'

const WINDOW_HEIGHT = 844

function anchorAt(top: number, height: number) {
  const anchor = document.createElement('div')
  anchor.setAttribute('data-toast-anchor', '')
  anchor.getBoundingClientRect = () => new DOMRect(0, top, 390, height)
  document.body.append(anchor)

  return anchor
}

afterEach(() => {
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

describe('bottomToastAnchor', () => {
  it('picks the anchor highest on screen, so a toast sits above the update bar and the tab bar', () => {
    vi.stubGlobal('innerHeight', WINDOW_HEIGHT)
    anchorAt(740, 70)
    const updateBar = anchorAt(680, 52)

    expect(bottomToastAnchor()).toBe(updateBar)
  })

  it('skips an anchor that is hidden, like the tab bar under the log screen', () => {
    vi.stubGlobal('innerHeight', WINDOW_HEIGHT)
    anchorAt(0, 0)
    const actions = anchorAt(760, 64)

    expect(bottomToastAnchor()).toBe(actions)
  })

  it('skips anchors scrolled off screen below or above', () => {
    vi.stubGlobal('innerHeight', WINDOW_HEIGHT)
    anchorAt(WINDOW_HEIGHT, 64)
    anchorAt(-80, 64)

    expect(bottomToastAnchor()).toBeUndefined()
  })

  it('has no anchor when nothing is marked', () => {
    expect(bottomToastAnchor()).toBeUndefined()
  })
})

describe('keyboardIsUp', () => {
  it('is true while the keyboard shrinks the visible area', () => {
    vi.stubGlobal('innerHeight', WINDOW_HEIGHT)
    vi.stubGlobal('visualViewport', { height: WINDOW_HEIGHT - 300, scale: 1 })

    expect(keyboardIsUp()).toBe(true)
  })

  it('is false when the visible area is the whole window', () => {
    vi.stubGlobal('innerHeight', WINDOW_HEIGHT)
    vi.stubGlobal('visualViewport', { height: WINDOW_HEIGHT, scale: 1 })

    expect(keyboardIsUp()).toBe(false)
  })

  it('is false without a visual viewport', () => {
    vi.stubGlobal('visualViewport', undefined)

    expect(keyboardIsUp()).toBe(false)
  })
})
