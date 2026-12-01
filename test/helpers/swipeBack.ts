import { act } from '@testing-library/react'

async function dragBack(finished: boolean) {
  const handler = document.querySelector('ion-router-outlet')?.swipeHandler

  if (!handler) {
    throw new Error('no swipe-back handler on the root outlet')
  }

  await act(async () => {
    await handler.onStart()
    handler.onEnd(finished)
  })
}

export const swipeBack = () => dragBack(true)

export const cancelSwipeBack = () => dragBack(false)
