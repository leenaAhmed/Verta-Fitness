import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import ExerciseMedia from './exercises/ExerciseMedia'
import { CloseIcon } from './icons'

const CLOSE_AFTER_PX = 90

interface ModalProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  footer?: ReactNode
}

/** A native <dialog>: focus trapping, Esc to close and the backdrop come for free. */
export default function Modal({ open, onClose, title, children, footer }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      dialog.focus() // rather than a ring around the close button
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  // On phones the sheet can be pulled down by its header to close it.
  const pull = useRef<number | null>(null)
  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'mouse' || (e.target as Element).closest('button')) return
    pull.current = e.clientY
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (pull.current === null || !ref.current) return
    ref.current.style.transition = 'none'
    ref.current.style.transform = `translateY(${Math.max(0, e.clientY - pull.current)}px)`
  }
  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    if (pull.current === null || !ref.current) return
    const distance = e.type === 'pointerup' ? e.clientY - pull.current : 0
    pull.current = null
    ref.current.style.transition = ''
    ref.current.style.transform = ''
    if (distance > CLOSE_AFTER_PX) onClose()
  }

  return (
    <dialog
      ref={ref}
      className="modal"
      tabIndex={-1}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      {open && (
        <>
          <div
            className="modal-head"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <h3>{title}</h3>
            <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
              <CloseIcon />
            </button>
          </div>
          <div className="modal-body">{children}</div>
          {footer && <div className="modal-foot">{footer}</div>}
        </>
      )}
    </dialog>
  )
}

/** Full-screen view of an image. Click anywhere or press Esc to close. */
export function Lightbox({ src, alt, onClose }: { src: string | null; alt: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (src && !dialog.open) dialog.showModal()
    if (!src && dialog.open) dialog.close()
  }, [src])

  return (
    <dialog ref={ref} className="lightbox-dialog" onClose={onClose} aria-label={alt}>
      {src && (
        <button type="button" className="lightbox" onClick={onClose} aria-label="Close full-size view">
          <span className="lightbox-frame">
            <ExerciseMedia src={src} alt={alt} />
          </span>
        </button>
      )}
    </dialog>
  )
}
