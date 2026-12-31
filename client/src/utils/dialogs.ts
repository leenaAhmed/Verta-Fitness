/*
 * In-app replacements for the browser's confirm() and alert(), callable from
 * anywhere. <DialogHost> (mounted once in App) shows them.
 */
export interface DialogAction<T extends string = string> {
  value: T
  label: string
  /** Styled in red, for actions that lose something. */
  destructive?: boolean
}

export interface DialogRequest<T extends string = string> {
  title: string
  message: string
  /** Leave out for a message that can only be dismissed. */
  actions?: DialogAction<T>[]
  /** The button that changes nothing. */
  cancelLabel?: string
}

interface State {
  dialog: (DialogRequest & { resolve: (value: string | null) => void }) | null
  toast: { id: number; message: string } | null
}

const TOAST_MS = 3200

let state: State = { dialog: null, toast: null }
let toastTimer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function set(patch: Partial<State>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

export const dialogStore = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}

/** Shows a dialog. Resolves to the chosen action, or null when it is cancelled or dismissed. */
export function ask<T extends string>(request: DialogRequest<T>): Promise<T | null> {
  answer(null) // only one dialog at a time
  return new Promise((resolve) => {
    set({ dialog: { ...request, resolve: resolve as (value: string | null) => void } })
  })
}

/** Closes the open dialog with an answer. */
export function answer(value: string | null) {
  const { dialog } = state
  if (!dialog) return
  set({ dialog: null })
  dialog.resolve(value)
}

/** A short message that something changed. Goes away by itself. */
export function toast(message: string) {
  clearTimeout(toastTimer)
  set({ toast: { id: Date.now(), message } })
  toastTimer = setTimeout(() => set({ toast: null }), TOAST_MS)
}
