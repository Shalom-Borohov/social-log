import { useIonToast } from '@ionic/react'
import type { ToastOptions } from '@ionic/core/components'
import { COMMON_COPY } from '../copy/common'
import { bottomToastAnchor, keyboardIsUp } from './toastAnchor'
import './toast.css'

export const TOAST_DURATION_MS = 2500

const UNDO_TOAST_DURATION_MS = 5000

const placement = (keyboardUp: boolean) =>
  keyboardUp
    ? { position: 'top' as const, swipeGesture: 'vertical' as const }
    : { position: 'bottom' as const, swipeGesture: 'vertical' as const, positionAnchor: bottomToastAnchor() }

export function useToast() {
  const [presentToast, dismissToast] = useIonToast()

  function show(options: ToastOptions) {
    const keyboardUp = keyboardIsUp()
    const viewport = window.visualViewport

    function moveWhenKeyboardChanges() {
      if (keyboardIsUp() !== keyboardUp) {
        viewport?.removeEventListener('resize', moveWhenKeyboardChanges)
        void dismissToast().then(() => show(options))
      }
    }

    viewport?.addEventListener('resize', moveWhenKeyboardChanges)

    return presentToast({
      ...options,
      ...placement(keyboardUp),
      onDidDismiss: () => viewport?.removeEventListener('resize', moveWhenKeyboardChanges),
    })
  }

  const toast = (message: string) => show({ message, duration: TOAST_DURATION_MS })

  const toastWithUndo = (message: string, onUndo: () => void) =>
    show({
      message,
      duration: UNDO_TOAST_DURATION_MS,
      buttons: [{ text: COMMON_COPY.cancel, role: 'cancel', handler: onUndo }],
    })

  return { toast, toastWithUndo }
}
