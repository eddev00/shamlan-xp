import { useEffect, useRef } from 'react'
import 'xp.css/dist/XP.css'
import './XPInformationDialog.css'

export type XPInformationDialogPayload = {
  title?: string
  message: string
  gameWindowId?: string // ID of the game window to close when OK is clicked
  gifSrc?: string // Optional GIF source to display instead of icon
}
// test
type XPInformationDialogProps = {
  title?: string
  message: string
  gameWindowId?: string
  gifSrc?: string
  onClose: () => void
}

export function XPInformationDialog({ title = 'Information', message, gifSrc, onClose }: XPInformationDialogProps) {
  const okButtonRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    okButtonRef.current?.focus()
    // Play alert sound when dialog opens
    const audio = new Audio('/assets/sounds/alert.mp3')
    audio.play().catch(() => {
      // Ignore errors if audio fails to play
    })
  }, [])

  const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      handleClose()
    }
  }

  const handleClose = () => {
    onClose()
  }

  return (
    <div
      className="window xp-information-window"
      role="dialog"
      aria-modal="true"
      aria-labelledby="xp-information-dialog-title"
      aria-describedby="xp-information-dialog-message"
      onKeyDown={handleKeyDown}
    >
      <div className="title-bar">
        <div className="title-bar-text" id="xp-information-dialog-title">
          {title}
        </div>
        <div className="title-bar-controls">
          {/* Only show the close button (no minimize / maximize) */}
          <button 
            aria-label="Close" 
            onClick={handleClose}
            onTouchEnd={(e) => {
              e.preventDefault()
              e.stopPropagation()
              handleClose()
            }}
          />
        </div>
      </div>
      <div className="window-body">
        <div className="field-row" style={{ alignItems: 'flex-start', gap: 12 }}>
          {gifSrc ? (
            <img
              src={gifSrc}
              alt=""
              aria-hidden="true"
              className="xp-information-gif"
            />
          ) : (
            <img
              src="./assets/gui/taskbar/welcome.webp"
              alt=""
              aria-hidden="true"
              className="xp-information-icon"
            />
          )}
          <p id="xp-information-dialog-message" style={{ margin: 0, flex: 1, wordWrap: 'break-word' }}>
            {message}
          </p>
        </div>
        <section className="field-row" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
          {/* OK button uses xp.css button styles */}
          <button 
            ref={okButtonRef} 
            onClick={handleClose}
            onTouchEnd={(e) => {
              e.preventDefault()
              e.stopPropagation()
              handleClose()
            }}
          >
            OK
          </button>
        </section>
      </div>
    </div>
  )
}

