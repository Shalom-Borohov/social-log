const TOAST_ANCHOR_ATTRIBUTE = 'data-toast-anchor'

const KEYBOARD_MIN_HEIGHT_PX = 150

const UNZOOMED_SCALE = 1

export const TOAST_ANCHOR = { [TOAST_ANCHOR_ATTRIBUTE]: '' } as const

function onScreenTop(element: HTMLElement) {
  const { top, bottom, height } = element.getBoundingClientRect()

  return height > 0 && top < window.innerHeight && bottom > 0 ? top : undefined
}

export function bottomToastAnchor(): HTMLElement | undefined {
  let highest: { anchor: HTMLElement; top: number } | undefined

  for (const anchor of document.querySelectorAll<HTMLElement>(`[${TOAST_ANCHOR_ATTRIBUTE}]`)) {
    const top = onScreenTop(anchor)

    if (top !== undefined && (!highest || top < highest.top)) {
      highest = { anchor, top }
    }
  }

  return highest?.anchor
}

export function keyboardIsUp() {
  const viewport = window.visualViewport

  return viewport
    ? viewport.scale <= UNZOOMED_SCALE && viewport.height < window.innerHeight - KEYBOARD_MIN_HEIGHT_PX
    : false
}
