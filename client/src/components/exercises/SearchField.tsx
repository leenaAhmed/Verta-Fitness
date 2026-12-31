import { useEffect, useRef, useState } from 'react'
import { CloseIcon, SearchIcon } from '../icons'

const DELAY_MS = 150

interface Props {
  value: string
  placeholder: string
  onChange: (value: string) => void
}

/** The value lives in the address, which updates too slowly to type into, so the text being typed is kept here. */
export default function SearchField({ value, placeholder, onChange }: Props) {
  const [typed, setTyped] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const latest = useRef(onChange)
  useEffect(() => {
    latest.current = onChange
  })
  useEffect(() => () => clearTimeout(timer.current), [])

  if (typed !== null && typed === value) setTyped(null) // the address has caught up
  const text = typed ?? value

  function type(next: string) {
    setTyped(next)
    clearTimeout(timer.current)
    if (next !== value) timer.current = setTimeout(() => latest.current(next), DELAY_MS)
  }

  return (
    <label className="search">
      <SearchIcon />
      <input
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        placeholder={placeholder}
        aria-label="Search exercises"
        value={text}
        onChange={(e) => type(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      {text && (
        <button type="button" aria-label="Clear search" onClick={() => type('')}>
          <CloseIcon />
        </button>
      )}
    </label>
  )
}
