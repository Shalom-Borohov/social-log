const WIDE_SURFACE_MIN_WIDTH = 200

function markWidePress(event: Event) {
  const button = event.target instanceof Element ? event.target.closest('button') : null

  button?.toggleAttribute('data-wide-press', button.offsetWidth > WIDE_SURFACE_MIN_WIDTH)
}

function letWebKitShowActiveOnTouch() {}

export function listenForPresses(root: Document) {
  root.addEventListener('pointerdown', markWidePress, { capture: true, passive: true })
  root.addEventListener('touchstart', letWebKitShowActiveOnTouch, { passive: true })
}
