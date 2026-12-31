import { useEffect, useState } from 'react'
import { errorMessage } from '../../api/client'
import type { FinishedWorkout } from '../../types'
import { canShareFile, downloadFile, shareFile } from '../../utils/share'
import { captionIdeas, drawShareCard } from '../../utils/shareCard'
import Modal from '../Modal'
import { ShareIcon } from '../icons'

/** Preview of the workout card with a caption to pick or write, then the share sheet. */
export default function ShareCardModal({ workout, onClose }: { workout: FinishedWorkout | null; onClose: () => void }) {
  return (
    <Modal open={workout !== null} onClose={onClose} title="Show it off">
      {workout && <ShareCard key={workout.id} workout={workout} />}
    </Modal>
  )
}

function ShareCard({ workout }: { workout: FinishedWorkout }) {
  const ideas = captionIdeas(workout)
  const [caption, setCaption] = useState(ideas[0])
  const [atHome, setAtHome] = useState(workout.noEquipment)
  // Drawn ahead of the tap: iPhone only opens the share sheet straight from one.
  const [card, setCard] = useState<{ file: File; url: string; caption: string; atHome: boolean } | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let url: string | null = null
    // Drawing is too slow to repeat for every letter typed.
    const timer = setTimeout(() => {
      drawShareCard(workout, caption.trim() || captionIdeas(workout)[0], atHome)
        .then((file) => {
          if (cancelled) return
          url = URL.createObjectURL(file)
          setCard({ file, url, caption, atHome })
        })
        .catch((err) => !cancelled && setMessage(errorMessage(err)))
    }, 200)
    return () => {
      cancelled = true
      clearTimeout(timer)
      // the next preview replaces this one a moment later
      if (url) setTimeout(URL.revokeObjectURL, 2000, url)
    }
  }, [workout, caption, atHome])

  // Never send a card that is still showing the previous caption.
  const ready = card !== null && card.caption === caption && card.atHome === atHome
  const shareable = card !== null && canShareFile(card.file)

  async function share() {
    if (!card) return
    setMessage(null)
    if (shareable) {
      const result = await shareFile(card.file)
      if (result !== 'failed') return
    }
    downloadFile(card.file)
    setMessage('Image saved to your downloads')
  }

  return (
    <div className="share-modal stack">
      {card ? (
        <img className="share-preview" src={card.url} alt={`Workout card: ${caption}`} />
      ) : (
        <div className="share-preview" />
      )}

      <div className="chips" role="group" aria-label="Caption ideas">
        {ideas.map((idea) => (
          <button
            key={idea}
            type="button"
            className={`chip${caption === idea ? ' on' : ''}`}
            aria-pressed={caption === idea}
            onClick={() => setCaption(idea)}
          >
            {idea}
          </button>
        ))}
        <button
          type="button"
          className={`chip${atHome ? ' on' : ''}`}
          aria-pressed={atHome}
          onClick={() => setAtHome((v) => !v)}
        >
          🏠 At home
        </button>
      </div>

      <label className="field">
        <span>Or write your own</span>
        <input
          className="input"
          dir="auto"
          maxLength={50}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />
      </label>

      <button type="button" className="btn btn-block" disabled={!ready} onClick={share}>
        {card && !shareable ? 'Save image' : 'Share'} <ShareIcon width={18} height={18} />
      </button>
      {message && (
        <p className="muted small" role="status" style={{ textAlign: 'center' }}>
          {message}
        </p>
      )}
    </div>
  )
}
