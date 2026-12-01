import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { listenForPresses } from '../../src/press/widePresses'

const FULL_ROW_WIDTH = 338

const SHORT_WIDTH = 120

function aButtonAtWidth(width: number) {
  const button = document.createElement('button')
  const label = document.createElement('span')

  button.append(label)
  document.body.append(button)
  Object.defineProperty(button, 'offsetWidth', { configurable: true, value: width })

  return { button, label }
}

const press = (target: Element) => target.dispatchEvent(new Event('pointerdown', { bubbles: true }))

describe('pressing a button', () => {
  beforeEach(() => {
    listenForPresses(document)
  })

  afterEach(() => {
    document.body.replaceChildren()
  })

  it('marks a button wider than 200px, so it changes colour instead of shrinking', () => {
    const { button } = aButtonAtWidth(FULL_ROW_WIDTH)

    press(button)

    expect(button).toHaveAttribute('data-wide-press')
  })

  it('listens for touches, so iOS Safari shows the pressed state of every button', () => {
    const root = document.implementation.createHTMLDocument()
    const addListener = vi.spyOn(root, 'addEventListener')

    listenForPresses(root)

    expect(addListener).toHaveBeenCalledWith('touchstart', expect.any(Function), { passive: true })
  })

  it('leaves a narrow button to shrink, also when the press lands on its text', () => {
    const { button, label } = aButtonAtWidth(FULL_ROW_WIDTH)

    press(button)
    Object.defineProperty(button, 'offsetWidth', { configurable: true, value: SHORT_WIDTH })
    press(label)

    expect(button).not.toHaveAttribute('data-wide-press')
  })
})
