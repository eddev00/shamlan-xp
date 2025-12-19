import { useEffect, useState, useRef } from 'react'
import './MSNNotification.css'

type MSNNotificationProps = {
  show: boolean
  onClose?: () => void
}

type NotificationStage = 'first' | 'second' | 'none'

export function MSNNotification({ show, onClose }: MSNNotificationProps) {
  const [stage, setStage] = useState<NotificationStage>('none')
  const [visible, setVisible] = useState(false)
  const timersRef = useRef<number[]>([])
  const onCloseRef = useRef(onClose)
  
  // Keep onClose ref up to date
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    // Clear all previous timers
    timersRef.current.forEach(timer => clearTimeout(timer))
    timersRef.current = []

    if (!show) {
      // When show becomes false, reset state
      const resetTimer = setTimeout(() => {
        setVisible(false)
        setStage('none')
      }, 0)
      timersRef.current.push(resetTimer)
      return () => {
        timersRef.current.forEach(timer => clearTimeout(timer))
        timersRef.current = []
      }
    }

    // When show becomes true, always start from the beginning
    // First, ensure we're in the initial state
    const initTimer = setTimeout(() => {
      setStage('first')
      setVisible(false)
    }, 0)
    timersRef.current.push(initTimer)
    
    // Small delay before showing to trigger animation
    const showTimer = setTimeout(() => {
      setVisible(true)
      // Play balloon sound when first notification appears
      const audio = new Audio("/assets/sounds/Windows XP Balloon Sound.mp3")
      audio.play().catch((error) => {
        console.error("Failed to play notification sound:", error)
      })
      
      // After first notification becomes visible, wait 5 seconds, then fade out
        const FIRST_NOTIFICATION_DURATION = 5000 // 5 seconds
        const timer2 = setTimeout(() => {
          setVisible(false)
          // Wait for fade out animation (300ms) + 5 seconds gap, then show second
          const FADE_OUT_DURATION = 300 // Match CSS transition duration
          const GAP_BETWEEN_NOTIFICATIONS = 5000 // 5 seconds after first disappears
          const timer2a = setTimeout(() => {
            setStage('second')
            const timer2b = setTimeout(() => {
              setVisible(true)
              // Play balloon sound when second notification appears
              const audio = new Audio("/assets/sounds/Windows XP Balloon Sound.mp3")
              audio.play().catch((error) => {
                console.error("Failed to play notification sound:", error)
              })
              // After second notification becomes visible, wait 5 seconds, then fade out
              const timer3 = setTimeout(() => {
                setVisible(false)
                // Wait for fade out animation, then close
                const timer3a = setTimeout(() => {
                  onCloseRef.current?.()
                }, 300) // Match CSS transition duration
                timersRef.current.push(timer3a)
              }, 5000)
              timersRef.current.push(timer3)
            }, 10)
            timersRef.current.push(timer2b)
          }, FADE_OUT_DURATION + GAP_BETWEEN_NOTIFICATIONS)
          timersRef.current.push(timer2a)
        }, FIRST_NOTIFICATION_DURATION)
        timersRef.current.push(timer2)
    }, 50) // Small delay to ensure smooth animation
    timersRef.current.push(showTimer)

    return () => {
      timersRef.current.forEach(timer => clearTimeout(timer))
      timersRef.current = []
    }
  }, [show])

  if (!show || stage === 'none') return null

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation()
    onClose?.()
  }

  const isSecondStage = stage === 'second'

  return (
    <div className={`msn-notification ${visible ? 'msn-notification-visible' : ''}`}>
      <div className="msn-notification-content">
        <div className="msn-notification-header">
          <div className="msn-notification-header-left">
            <img 
              src="/assets/gui/desktop/MSN Messenger.png" 
              alt="MSN Messenger" 
              className="msn-notification-header-icon"
            />
            <span className="msn-notification-header-title">MSN messenger</span>
          </div>
          <button 
            className="msn-notification-close-button"
            onClick={handleClose}
            aria-label="Close notification"
          >
            <img src="/assets/gui/msn/close.png" alt="Close" />
          </button>
        </div>
        <div className="msn-notification-body">
          {!isSecondStage ? (
            <>
              <div className="msn-notification-body-content">
                <img 
                  src="/assets/gui/msn/msn-user-1.png" 
                  alt="User" 
                  className="msn-notification-user-image"
                />
                <div className="msn-notification-message">
                  Shamlan Ai Friend Has just signed in.
                </div>
              </div>
              <img 
                src="/assets/gui/msn/msn-logo.png" 
                alt="MSN" 
                className="msn-notification-logo"
              />
            </>
          ) : (
            <>
              <div className="msn-notification-message-centered">
                <div className="msn-notification-announcer">Shamlan Ai Friend Says:</div>
                <div className="msn-notification-message-text">
                  Hi, I am Shamlan's Ai friend, ask me anything about Shamlan!
                </div>
              </div>
              <img 
                src="/assets/gui/msn/msn-logo.png" 
                alt="MSN" 
                className="msn-notification-logo"
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
