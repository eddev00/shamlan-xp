import { useEffect, useRef } from 'react'
import 'xp.css/dist/XP.css'
import './XPErrorDialog.css'

export type XPErrorDialogPayload = {
  title?: string
  message: string
}

type XPErrorDialogProps = {
  title?: string
  message: string
  onClose: () => void
}

export function XPErrorDialog({ title = 'Error', message, onClose }: XPErrorDialogProps) {
  const okButtonRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    okButtonRef.current?.focus()
  }, [])

  const handleKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
    }
  }

  return (
    <div
      className="window xp-error-window"
      role="dialog"
      aria-modal="true"
      aria-labelledby="xp-error-dialog-title"
      aria-describedby="xp-error-dialog-message"
      onKeyDown={handleKeyDown}
    >
      <div className="title-bar">
        <div className="title-bar-text" id="xp-error-dialog-title">
          {title}
        </div>
        <div className="title-bar-controls">
          {/* Only show the close button (no minimize / maximize) */}
          <button 
            aria-label="Close" 
            onClick={onClose}
            onTouchEnd={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onClose()
            }}
          />
        </div>
      </div>
      <div className="window-body">
        <div className="field-row" style={{ alignItems: 'flex-start', gap: 12 }}>
          <img
            src="./assets/gui/icons/error-window.png"
            alt=""
            aria-hidden="true"
            className="xp-error-icon"
          />
          <p id="xp-error-dialog-message" style={{ margin: 0 }}>
            {message}
          </p>
        </div>
        <section className="field-row" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
          {/* OK button uses xp.css button styles */}
          <button 
            ref={okButtonRef} 
            onClick={onClose}
            onTouchEnd={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onClose()
            }}
          >
            OK
          </button>
        </section>
      </div>
    </div>
  )
}

