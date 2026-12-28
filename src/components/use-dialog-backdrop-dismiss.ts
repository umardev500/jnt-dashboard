import { useRef } from 'react'
import type { MouseEvent, PointerEvent } from 'react'

function isBackdropClick(
  event: MouseEvent<HTMLDialogElement> | PointerEvent<HTMLDialogElement>,
) {
  if (event.target !== event.currentTarget) return false
  const bounds = event.currentTarget.getBoundingClientRect()
  return (
    event.clientX < bounds.left ||
    event.clientX > bounds.right ||
    event.clientY < bounds.top ||
    event.clientY > bounds.bottom
  )
}

export function useDialogBackdropDismiss(onDismiss?: () => void) {
  const pressedBackdrop = useRef(false)
  return {
    onPointerDown(event: PointerEvent<HTMLDialogElement>) {
      pressedBackdrop.current = isBackdropClick(event)
    },
    onPointerCancel() {
      pressedBackdrop.current = false
    },
    onClick(event: MouseEvent<HTMLDialogElement>) {
      if (pressedBackdrop.current && isBackdropClick(event)) {
        if (onDismiss) onDismiss()
        else event.currentTarget.close()
      }
      pressedBackdrop.current = false
    },
  }
}
