import { useEffect, useState } from "react"
import "./Paint.css"

type PaintProps = {
  windowId: string
}

export function Paint({ windowId: _windowId }: PaintProps) {
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Simulate loading time
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 500)

    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="paint-container">
      {isLoading && (
        <div className="paint-loading">
          <img
            src="/assets/gui/LoadingIndicators-hourglass.gif"
            alt="Loading"
          />
          <span>Loading Paint...</span>
        </div>
      )}
      <iframe
        src="/xp-paint-source/index.html"
        title="Paint"
        className="paint-iframe"
        style={{
          display: isLoading ? 'none' : 'block',
          width: '100%',
          height: '100%',
          border: 'none',
          backgroundColor: '#c0c0c0',
        }}
        onLoad={() => setIsLoading(false)}
      />
    </div>
  )
}

