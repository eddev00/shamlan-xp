import { useEffect } from 'react'
import './ShutdownModal.css'

type ShutdownModalProps = {
  type: 'shutdown' | 'logoff'
  isOpen: boolean
  onClose: () => void
  onRestart?: () => void
  onLogoff?: () => void
  onShutdown?: () => void
}

export function ShutdownModal({ type, isOpen, onClose, onRestart, onLogoff, onShutdown }: ShutdownModalProps) {
  const playShutdownSound = () => {
    const audio = new Audio('/assets/sounds/shutdown.mp3')
    audio.play().catch(() => {
      // console.error('Failed to play shutdown sound:', error)
    })
  }

  useEffect(() => {
    if (isOpen) {
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden'
      
      // Add saturate filter class to main screen (not body, so modal isn't affected)
      const mainScreen = document.querySelector('.main-screen') as HTMLElement
      if (mainScreen) {
        mainScreen.classList.add('shutdown-filter-active')
      }
      
      // Handle Escape key to close modal
      const handleEscape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          onClose()
        }
      }
      
      document.addEventListener('keydown', handleEscape)
      
      return () => {
        document.body.style.overflow = ''
        const mainScreen = document.querySelector('.main-screen') as HTMLElement
        if (mainScreen) {
          mainScreen.classList.remove('shutdown-filter-active')
        }
        document.removeEventListener('keydown', handleEscape)
      }
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const isShutdown = type === 'shutdown'

  return (
    <>
      {/* Gray fade overlay */}
      <div className="shutdown-overlay" onClick={onClose} />
      
      {/* Modal */}
      <div className="shutdown-modal-container">
        <div className="shutdown-modal" onClick={(e) => e.stopPropagation()}>
          <div className="shutdown-modal-header">
           
            <div className="shutdown-modal-title">
              {isShutdown ? "Turn off Shamlan's XP" : "Log off Shamlan's XP"}
            </div>
          </div>
          
          <div className="shutdown-modal-body">
            {isShutdown ? (
              <div className="shutdown-modal-content">
                <div className="shutdown-options">
                  <label
                    className="shutdown-option"
                    onClick={() => {
                      playShutdownSound()
                      onClose()
                      onRestart?.()
                    }}
                  >
                    <img src="/assets/gui/shutdown/restart.webp" alt="Restart" className="restart" />
                    <span>Restart</span>
                  </label>
                  <label
                    className="shutdown-option"
                    onClick={() => {
                      playShutdownSound()
                      onClose()
                      onShutdown?.()
                    }}
                  >
                    <img src="/assets/gui/shutdown/shutdown.webp" alt="Shutdown" className="shutdown" />
                    <span>Shut down</span>
                  </label>
                </div>
              </div>
            ) : (
              <div className="shutdown-modal-content">
                <div className="shutdown-options">
                  <label
                    className="shutdown-option"
                    onClick={() => {
                      playShutdownSound()
                      onClose()
                      onRestart?.()
                    }}
                  >
                    <img src="/assets/gui/shutdown/restart.webp" alt="Restart" className="restart" />
                    <span>Restart</span>
                  </label>
                  <label
                    className="shutdown-option"
                    onClick={() => {
                      playShutdownSound()
                      onClose()
                      onLogoff?.()
                    }}
                  >
                    <img src="/assets/gui/shutdown/logoff.webp" alt="Log Off" className="logoff" />
                    <span>Log Off</span>
                  </label>
                </div>
              </div>
            )}
          </div>
          
          <div className="shutdown-modal-footer">
           
            <button className="shutdown-modal-button " onClick={onClose}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

