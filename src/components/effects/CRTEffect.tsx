import { useEffect } from 'react'

type CRTEffectProps = {
  enabled?: boolean
}

export function CRTEffect({ enabled = true }: CRTEffectProps) {
  useEffect(() => {
    const body = document.body
    if (!enabled) {
      body.classList.remove('crt-brightness')
      return
    }

    body.classList.add('crt-turning-on', 'crt-brightness')
    const removeTurningOn = window.setTimeout(() => {
      body.classList.remove('crt-turning-on')
    }, 300)

    return () => {
      window.clearTimeout(removeTurningOn)
      body.classList.add('crt-turning-off')
      window.setTimeout(() => {
        body.classList.remove('crt-turning-off', 'crt-brightness')
      }, 250)
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <>
      <div className="crt-effect" aria-hidden="true" />
      <div className="crt-scanline" aria-hidden="true" />
      <div className="crt-flicker" aria-hidden="true" />
      <div className="crt-vignette" aria-hidden="true" />
      <div className="crt-noise" aria-hidden="true" />
      <div className="crt-aberration" aria-hidden="true" />
      <div className="crt-persistence" aria-hidden="true" />
    </>
  )
}

