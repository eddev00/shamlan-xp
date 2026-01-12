import { useEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import '../../styles/gui/boot.css'
import { getSocialLinksConfig } from '../../config/socialLinksConfig'

type LoginScreenProps = {
  onLogin?: () => void
  onRestart?: () => void
  mode?: 'login' | 'welcome'
}

function LoginScreen({ onLogin, onRestart, mode = 'login' }: LoginScreenProps) {
  const isWelcome = mode === 'welcome'
  const loginScreenRef = useRef<HTMLDivElement>(null)
  const socialLinks = getSocialLinksConfig()

  const playShutdownSound = () => {
    const audio = new Audio('/assets/sounds/shutdown.mp3')
    audio.play().catch(() => {
      // console.error('Failed to play shutdown sound:', error)
    })
  }

  useEffect(() => {
    // Add fade-in class after mount to trigger opacity transitions
    // Skip fade-in for welcome mode as it should be immediately visible
    if (isWelcome) {
      if (loginScreenRef.current) {
        loginScreenRef.current.classList.add("login-screen-fade-in");
      }
      return;
    }
    
    const timer = setTimeout(() => {
      if (loginScreenRef.current) {
        loginScreenRef.current.classList.add("login-screen-fade-in");
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [isWelcome]);

  const handleActivate = () => {
    if (isWelcome) return
    onLogin?.()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (isWelcome) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onLogin?.()
    }
  }

  const hiddenSectionProps = isWelcome ? { 'aria-hidden': true } : undefined
  const welcomeMessageClass = `welcome-message ${
    isWelcome ? 'visible' : 'welcome-message-initial-hidden'
  }`

  return (
    <div
      id="login-screen"
      style={{ display: 'flex', pointerEvents: 'auto' }}
      aria-live="polite"
    >
      <div
        ref={loginScreenRef}
        className={`login-screen login-screen-initial-display ${isWelcome ? 'login-screen-welcome' : ''}`}
      >
        <div className="login-screen-inner">
          <div className="login-screen-center">
            <div className="left" {...hiddenSectionProps}>
              <img
                alt="Windows XP Loading"
                src="/assets/gui/boot/loading.svg"
                draggable="false"
                className="xp-logo-image"
              />
              <div className="left-text">
                <span className="desktop-login-instruction">
                  To begin, click on{' '}
                  <span className="login-instruction-name">Shamlan user</span> to log in
                </span>
              </div>
            </div>

            {!isWelcome && <hr className="login-separator mobile-only" />}
            <div className="login-divider" aria-hidden="true"></div>

            <div className="right" {...hiddenSectionProps}>
              <div
                className="interactive back-gradient"
                role="button"
                tabIndex={isWelcome ? -1 : 0}
                onClick={handleActivate}
                onKeyDown={handleKeyDown}
                aria-label="Log in as Shamlan"
                aria-hidden={isWelcome}
              >
                <div className="user">
                  {/* force 70x70 test*/}
                  <img
                    style={{ width: '70px', height: '70px' }}
                    alt="User Profile"
                    src={socialLinks.profilePictureUrl || "/assets/gui/boot/userlogin.png"}
                    draggable="false"
                    decoding="async"
                  />
                </div>
                <div className="text-wrap">
                  <div className="name">Shamlan</div>
                  <div className="user-title">Digital creator</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div 
          className="turn-off" 
          {...hiddenSectionProps}
          onClick={() => {
            if (!isWelcome) {
              playShutdownSound()
              onRestart?.()
            }
          }}
          role={isWelcome ? undefined : "button"}
          tabIndex={isWelcome ? -1 : 0}
          onKeyDown={(e) => {
            if (!isWelcome && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault()
              playShutdownSound()
              onRestart?.()
            }
          }}
          style={isWelcome ? undefined : { cursor: 'pointer' }}
        >
          <img
            alt="Restart"
            src="/assets/gui/start-menu/restart.webp"
            draggable="false"
            id="shutdown-icon"
          />
          <div className="shutdown-text" id="shutdown-text">
            Restart Shamlan XP
          </div>
        </div>

        <div className="right-bottom" {...hiddenSectionProps}>
          <span className="desktop-bottom-detail">
            After you log on, the system&apos;s yours to explore.
          </span>
          <span className="desktop-bottom-detail">Every detail has been designed with a purpose.</span>
          <span className="mobile-bottom-detail">Tap on the user icon to begin</span>
        </div>
      </div>

      <div className={welcomeMessageClass}>
        <span className="welcome-image-fallback">welcome</span>
      </div>
    </div>
  )
}

export default LoginScreen

