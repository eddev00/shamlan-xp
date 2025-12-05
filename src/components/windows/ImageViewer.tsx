import { useState, useRef, useEffect } from "react"
import "./ImageViewer.css"

export type ImageViewerImage = {
  name: string
  src: string
  filePath?: string
}

export type ImageViewerPayload = {
  images: ImageViewerImage[]
  currentIndex: number
}

type ImageViewerProps = {
  windowId: string
  payload?: ImageViewerPayload
}

const MIN_ZOOM = 0.1
const MAX_ZOOM = 5
const ZOOM_STEP = 0.1

export function ImageViewer({ payload }: ImageViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(payload?.currentIndex ?? 0)
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const panStartRef = useRef<{ x: number; y: number } | null>(null)

  const images = payload?.images ?? []
  const currentImage = images[currentIndex]

  useEffect(() => {
    // Clamp index if payload changes
    if (!images.length) {
      setCurrentIndex(0)
      return
    }
    setCurrentIndex((prev) => {
      if (prev < 0) return 0
      if (prev >= images.length) return images.length - 1
      return prev
    })
  }, [images.length])

  const resetView = () => {
    setZoom(1)
    setRotation(0)
    setOffset({ x: 0, y: 0 })
  }

  const handleWheel: React.WheelEventHandler<HTMLDivElement> = (event) => {
    event.preventDefault()
    const delta = -Math.sign(event.deltaY) * ZOOM_STEP
    setZoom((prev) => {
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prev + delta))
      return Number(next.toFixed(2))
    })
  }

  const handleMouseDown: React.MouseEventHandler<HTMLDivElement> = (event) => {
    if (event.button !== 0) return
    event.preventDefault()
    setIsPanning(true)
    panStartRef.current = { x: event.clientX, y: event.clientY }
  }

  const handleMouseMove: React.MouseEventHandler<HTMLDivElement> = (event) => {
    if (!isPanning || !panStartRef.current) return
    event.preventDefault()
    const dx = event.clientX - panStartRef.current.x
    const dy = event.clientY - panStartRef.current.y
    panStartRef.current = { x: event.clientX, y: event.clientY }
    setOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy }))
  }

  const handleMouseUpOrLeave: React.MouseEventHandler<HTMLDivElement> = () => {
    setIsPanning(false)
    panStartRef.current = null
  }

  const goPrevious = () => {
    if (!images.length) return
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length)
    resetView()
  }

  const goNext = () => {
    if (!images.length) return
    setCurrentIndex((prev) => (prev + 1) % images.length)
    resetView()
  }

  const zoomIn = () => {
    setZoom((prev) =>
      Number(Math.min(MAX_ZOOM, prev + ZOOM_STEP).toFixed(2))
    )
  }

  const zoomOut = () => {
    setZoom((prev) =>
      Number(Math.max(MIN_ZOOM, prev - ZOOM_STEP).toFixed(2))
    )
  }

  const zoomFit = () => {
    // Simple implementation: reset to default
    resetView()
  }

  const zoomActual = () => {
    setZoom(1)
    setOffset({ x: 0, y: 0 })
  }

  const rotateCw = () => {
    setRotation((prev) => (prev + 90) % 360)
  }

  const rotateCcw = () => {
    setRotation((prev) => (prev + 270) % 360)
  }

  const hasImages = images.length > 0 && currentImage

  return (
    <appcontentholder className="imgviewer">
      <imagewrapper
        style={{ overflow: "hidden", position: "relative", cursor: "grab" }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
      >
        <span className="imagehelper" />
        {hasImages ? (
          <img
            referrerPolicy="no-referrer"
            src={currentImage.src}
            alt={currentImage.name}
            draggable={false}
            style={{
              transformOrigin: "center center",
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${zoom}) rotate(${rotation}deg)`,
              transition: "transform 0.05s linear",
              maxWidth: "none",
              maxHeight: "none",
              width: "auto",
              height: "auto",
            }}
          />
        ) : (
          <div className="imgviewer-empty">
            No images to display.
          </div>
        )}
      </imagewrapper>

      <imgviewcontrols>
        <ul>
          <li
            data-action="previous-image"
            title="Previous Image"
            onClick={goPrevious}
            className={images.length > 1 ? "" : "disabled"}
          />
          <li
            data-action="next-image"
            title="Next Image"
            onClick={goNext}
            className={images.length > 1 ? "" : "disabled"}
          />
          <divide />
          <li
            data-action="zoom-actual"
            title="Actual Size"
            onClick={zoomActual}
          />
          <li
            data-action="zoom-fit"
            title="Fit to Window"
            onClick={zoomFit}
          />
          <li
            data-action="slideshow"
            title="Start Slideshow"
            className="disabled"
          />
          <divide />
          <li data-action="zoom-in" title="Zoom In" onClick={zoomIn} />
          <li data-action="zoom-out" title="Zoom Out" onClick={zoomOut} />
          <divide />
          <li
            data-action="rotate-ccw"
            title="Rotate Counter Clockwise"
            onClick={rotateCcw}
          />
          <li
            data-action="rotate-cw"
            title="Rotate Clockwise"
            onClick={rotateCw}
          />
          <divide />
          <li
            data-action="delete-image"
            title="Delete"
            className="disabled"
          />
          <li
            data-action="print-image"
            title="Print"
            className="disabled"
          />
          <li
            data-action="save-image"
            title="Save As"
            className="disabled"
          />
          <li
            data-action="open-paint"
            title="Open with Paint"
            className="disabled"
          />
          <divide />
          <li
            data-action="help-imgviewer"
            title="Help"
            className="disabled"
          />
        </ul>
      </imgviewcontrols>
    </appcontentholder>
  )
}


