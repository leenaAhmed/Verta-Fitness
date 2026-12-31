import { useEffect, useRef, useSyncExternalStore } from 'react'
import { answer, dialogStore, toast } from '../utils/dialogs'

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

function invalidMessage(field: Field) {
  const label = field.labels?.[0]?.querySelector('span')?.textContent ?? field.getAttribute('aria-label')
  if (!label) return field.validationMessage
  return field.validity.valueMissing ? `${label} is required` : `${label}: ${field.validationMessage}`
}

/** Shows the dialogs and messages from utils/dialogs, and form errors in place of the browser's bubbles. */
export default function DialogHost() {
  const { dialog, toast: message } = useSyncExternalStore(dialogStore.subscribe, dialogStore.get)
  const ref = useRef<HTMLDialogElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (dialog && !el.open) el.showModal()
    if (!dialog && el.open) el.close()
    // Enter should never delete something by accident.
    if (dialog?.actions?.some((a) => a.destructive)) cancelRef.current?.focus()
  }, [dialog])

  useEffect(() => {
    function onInvalid(e: Event) {
      const field = e.target as Field
      e.preventDefault() // no browser bubble
      if (field.form?.querySelector(':invalid:not(fieldset)') !== field) return // report the first one only
      field.focus()
      toast(invalidMessage(field))
    }
    document.addEventListener('invalid', onInvalid, true)
    return () => document.removeEventListener('invalid', onInvalid, true)
  }, [])

  return (
    <>
      <dialog
        ref={ref}
        className="alert-dialog"
        role="alertdialog"
        aria-labelledby="alert-title"
        aria-describedby="alert-message"
        onCancel={() => answer(null)}
        onClick={(e) => e.target === ref.current && answer(null)}
      >
        {dialog && (
          <>
            <h3 id="alert-title">{dialog.title}</h3>
            <p id="alert-message">{dialog.message}</p>
            <div className="alert-actions">
              {dialog.actions?.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  className={a.destructive ? 'alert-btn destructive' : 'alert-btn main'}
                  onClick={() => answer(a.value)}
                >
                  {a.label}
                </button>
              ))}
              <button ref={cancelRef} type="button" className="alert-btn" onClick={() => answer(null)}>
                {dialog.cancelLabel ?? (dialog.actions ? 'Cancel' : 'OK')}
              </button>
            </div>
          </>
        )}
      </dialog>
      <div className="toast-region" role="status">
        {message && (
          <p key={message.id} className="toast">
            {message.message}
          </p>
        )}
      </div>
    </>
  )
}
