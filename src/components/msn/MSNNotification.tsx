import { useEffect, useState, useRef } from 'react'
import './MSNNotification.css'
import type { WindowState } from '../../contexts/WindowContext'

type MSNNotificationProps = {
  show: boolean
  onClose?: () => void
  windows?: WindowState[]
  onOpenMSN?: () => void
}

type NotificationStage = 'first' | 'second' | 'none'

export function MSNNotification({ show, onClose, windows = [], onOpenMSN }: MSNNotificationProps) {
  const [stage, setStage] = useState<NotificationStage>('none')
  const [visible, setVisible] = useState(false)
  const timersRef = useRef<number[]>([])
  const onCloseRef = useRef(onClose)
  const onOpenMSNRef = useRef(onOpenMSN)
  const hasStartedRef = useRef(false)
  
  // Keep refs up to date
  useEffect(() => {
    onCloseRef.current = onClose
    onOpenMSNRef.current = onOpenMSN
  }, [onClose, onOpenMSN])

  // Check if MSN window is open
  const isMSNOpen = useRef(() => {
    return windows.some(w => (w.program === 'msn' || w.program === 'messenger' || w.program === 'about') && !w.minimized)
  })
  
  // Update the function reference when windows change
  useEffect(() => {
    isMSNOpen.current = () => {
      return windows.some(w => (w.program === 'msn' || w.program === 'messenger' || w.program === 'about') && !w.minimized)
    }
  }, [windows])

  // Cancel notifications if MSN window opens while notifications are showing
  useEffect(() => {
    if (show && isMSNOpen.current()) {
      // Clear all timers
      timersRef.current.forEach(timer => clearTimeout(timer))
      timersRef.current = []
      // Mark as completed so notifications don't restart
      hasStartedRef.current = true
      // Use setTimeout to avoid calling setState synchronously in effect
      setTimeout(() => {
        setVisible(false)
        setStage('none')
        onCloseRef.current?.()
      }, 0)
    }
  }, [windows, show])

  useEffect(() => {
    // Clear all previous timers
    timersRef.current.forEach(timer => clearTimeout(timer))
    timersRef.current = []

    if (!show) {
      // When show becomes false, reset state but keep hasStartedRef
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

    // Check if MSN is already open - if so, don't show notifications
    if (isMSNOpen.current()) {
      onCloseRef.current?.()
      return
    }

    // If notifications have already started, don't restart them
    if (hasStartedRef.current) {
      return
    }

    // Mark as started to prevent restarting
    hasStartedRef.current = true

    // When show becomes true, always start from the beginning
    // First, ensure we're in the initial state
    const initTimer = setTimeout(() => {
      setStage('first')
      setVisible(false)
    }, 0)
    timersRef.current.push(initTimer)
    
    // Small delay before showing to trigger animation
    const showTimer = setTimeout(() => {
      // Check again if MSN was opened during the delay
      if (isMSNOpen.current()) {
        onCloseRef.current?.()
        return
      }

      setVisible(true)
      // Play new-alert sound when first notification appears
      const audio = new Audio("/assets/sounds/new-alert.mp3")
      audio.play().catch(() => {
        // console.error("Failed to play notification sound")
      })
      
      // After first notification becomes visible, wait 5 seconds, then fade out
        const FIRST_NOTIFICATION_DURATION = 5000 // 5 seconds
        const timer2 = setTimeout(() => {
          // Check if MSN was opened during first notification
          if (isMSNOpen.current()) {
            setVisible(false)
            const closeTimer = setTimeout(() => {
              hasStartedRef.current = true
              onCloseRef.current?.()
            }, 300)
            timersRef.current.push(closeTimer)
            return
          }

          setVisible(false)
          // Wait for fade out animation (300ms) + 5 seconds gap, then show second
          const FADE_OUT_DURATION = 300 // Match CSS transition duration
          const GAP_BETWEEN_NOTIFICATIONS = 5000 // 5 seconds after first disappears
          const timer2a = setTimeout(() => {
            // Check if MSN was opened during gap
            if (isMSNOpen.current()) {
              onCloseRef.current?.()
              return
            }

            setStage('second')
            const timer2b = setTimeout(() => {
              // Check again before showing second notification
              if (isMSNOpen.current()) {
                onCloseRef.current?.()
                return
              }

              setVisible(true)
              // Play type sound when second notification appears
              const audio = new Audio("/assets/sounds/type.mp3")
              audio.play().catch(() => {
                // console.error("Failed to play notification sound")
              })
              // After second notification becomes visible, wait 5 seconds, then fade out
              const timer3 = setTimeout(() => {
                setVisible(false)
                // Wait for fade out animation, then close
                const timer3a = setTimeout(() => {
                  hasStartedRef.current = true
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
  }, [show, windows])

  if (!show || stage === 'none') return null

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation()
    onClose?.()
  }

  const handleNotificationClick = (e: React.MouseEvent) => {
    // Don't handle click if clicking on the close button
    const target = e.target as HTMLElement
    if (target.closest('.msn-notification-close-button')) {
      return
    }
    
    e.preventDefault()
    e.stopPropagation()
    // Clear all timers to stop notifications
    timersRef.current.forEach(timer => clearTimeout(timer))
    timersRef.current = []
    setVisible(false)
    setStage('none')
    // Mark as completed so notifications don't restart
    hasStartedRef.current = true
    onClose?.()
    // Open MSN window
    if (onOpenMSNRef.current) {
      onOpenMSNRef.current()
    } else {
      // console.warn('onOpenMSN is not defined')
    }
  }

  const isSecondStage = stage === 'second'

  return (
    <div 
      className={`msn-notification ${visible ? 'msn-notification-visible' : ''}`}
      onClick={handleNotificationClick}
      style={{ cursor: 'pointer' }}
    >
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
          <div 
            className="msn-notification-close-button"
            onClick={handleClose}
            aria-label="Close notification"
          >
            <img src="/assets/gui/msn/notif_close.svg" alt="Close" />
          </div>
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
