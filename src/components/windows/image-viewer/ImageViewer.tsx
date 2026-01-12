import { useState, useRef, useEffect } from "react"
import "./ImageViewer.css"
import { useWindows } from "../../../contexts/WindowContext"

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

const MAX_ZOOM = 5
const ZOOM_STEP = 0.1
const INITIAL_CANVAS_SIZE = 460 // Initial canvas size for normal screens
const INITIAL_CANVAS_SIZE_SMALL = 300 // Initial canvas size for small screens
const MIN_CANVAS_SIZE = 300 // Minimum canvas size when zoomed out

// Check if screen is small (mobile/tablet)
const isSmallScreen = (): boolean => {
  return window.innerWidth <= 768 || window.innerHeight <= 600
}

export function ImageViewer({ windowId, payload }: ImageViewerProps) {
  const { updateWindowProperty } = useWindows()
  const [currentIndex, setCurrentIndex] = useState(payload?.currentIndex ?? 0)
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null)
  const [initialZoomCalculated, setInitialZoomCalculated] = useState(false)
  const [minZoom, setMinZoom] = useState(0.1) // Will be calculated based on image dimensions
  const panStartRef = useRef<{ x: number; y: number } | null>(null)
  const containerRef = useRef<HTMLElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)

  const images = payload?.images ?? []
  const currentImage = images[currentIndex]
  
  // Calculate zoom to fit image to a specific canvas size (respecting aspect ratio)
  const calculateZoomForCanvasSize = (imgWidth: number, imgHeight: number, canvasSize: number): number => {
    // Calculate the maximum dimension of the image
    const maxDimension = Math.max(imgWidth, imgHeight)
    // Calculate zoom so that maxDimension * zoom = canvasSize
    return canvasSize / maxDimension
  }
  
  // Calculate zoom to fit image in viewport (for fit-to-window functionality)
  const calculateFitZoom = (imgWidth: number, imgHeight: number, containerWidth: number, containerHeight: number): number => {
    const padding = 40 // Padding around the image
    const availableWidth = containerWidth - padding
    const availableHeight = containerHeight - padding
    
    const scaleX = availableWidth / imgWidth
    const scaleY = availableHeight / imgHeight
    
    // Use the smaller scale to ensure image fits both dimensions
    return Math.min(scaleX, scaleY, 1) // Cap at 1 (don't zoom in beyond actual size initially)
  }
  
  // Calculate initial zoom when image loads
  useEffect(() => {
    if (!currentImage || !containerRef.current || !imageRef.current) {
      setInitialZoomCalculated(false)
      setImageDimensions(null)
      return
    }
    
    const img = imageRef.current
    
    const handleImageLoad = () => {
      const imgWidth = img.naturalWidth
      const imgHeight = img.naturalHeight
      
      setImageDimensions({ width: imgWidth, height: imgHeight })
      
      if (!initialZoomCalculated) {
        // Calculate initial zoom based on canvas size (460x460 for normal, 300x300 for small screens)
        const initialCanvasSize = isSmallScreen() ? INITIAL_CANVAS_SIZE_SMALL : INITIAL_CANVAS_SIZE
        const initialZoom = calculateZoomForCanvasSize(imgWidth, imgHeight, initialCanvasSize)
        setZoom(initialZoom)
        
        // Calculate minimum zoom (300x300 canvas)
        const minZoomValue = calculateZoomForCanvasSize(imgWidth, imgHeight, MIN_CANVAS_SIZE)
        setMinZoom(minZoomValue)
        
        setInitialZoomCalculated(true)
      }
    }
    
    // If image already loaded, calculate immediately
    if (img.complete && img.naturalWidth > 0) {
      handleImageLoad()
    } else {
      img.addEventListener('load', handleImageLoad)
    }
    
    return () => {
      img.removeEventListener('load', handleImageLoad)
    }
  }, [currentImage?.src, initialZoomCalculated])
  
  // Reset initial zoom calculation when image changes
  useEffect(() => {
    setInitialZoomCalculated(false)
    setImageDimensions(null)
    setZoom(1) // Reset to 1 temporarily, will be recalculated when image loads
    setMinZoom(0.1) // Reset temporarily, will be recalculated when image loads
    setRotation(0)
    setOffset({ x: 0, y: 0 })
  }, [currentIndex])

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

  // Update window title when current image changes
  useEffect(() => {
    if (currentImage?.name) {
      const newTitle = `${currentImage.name} - Windows Picture and Fax Viewer`
      updateWindowProperty(windowId, 'title', newTitle)
    }
  }, [currentIndex, currentImage?.name, windowId, updateWindowProperty])

  const resetView = () => {
    // Reset to initial canvas size (460x460 for normal, 300x300 for small screens)
    if (imageDimensions) {
      const initialCanvasSize = isSmallScreen() ? INITIAL_CANVAS_SIZE_SMALL : INITIAL_CANVAS_SIZE
      const initialZoom = calculateZoomForCanvasSize(
        imageDimensions.width,
        imageDimensions.height,
        initialCanvasSize
      )
      setZoom(initialZoom)
    } else {
      setZoom(1)
    }
    setRotation(0)
    setOffset({ x: 0, y: 0 })
  }

  const handleWheel: React.WheelEventHandler<HTMLDivElement> = (event) => {
    event.preventDefault()
    const delta = -Math.sign(event.deltaY) * ZOOM_STEP
    setZoom((prev) => {
      const next = Math.min(MAX_ZOOM, Math.max(minZoom, prev + delta))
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
    // resetView will be called by the useEffect when currentIndex changes
  }

  const goNext = () => {
    if (!images.length) return
    setCurrentIndex((prev) => (prev + 1) % images.length)
    // resetView will be called by the useEffect when currentIndex changes
  }

  const zoomIn = () => {
    setZoom((prev) =>
      Number(Math.min(MAX_ZOOM, prev + ZOOM_STEP).toFixed(2))
    )
  }

  const zoomOut = () => {
    setZoom((prev) =>
      Number(Math.max(minZoom, prev - ZOOM_STEP).toFixed(2))
    )
  }

  const zoomFit = () => {
    if (!imageDimensions || !containerRef.current) {
      resetView()
      return
    }
    
    const container = containerRef.current
    const containerWidth = container.clientWidth
    const containerHeight = container.clientHeight
    const fitZoom = calculateFitZoom(
      imageDimensions.width,
      imageDimensions.height,
      containerWidth,
      containerHeight
    )
    
    setZoom(fitZoom)
    setOffset({ x: 0, y: 0 })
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
        ref={(el) => { containerRef.current = el as HTMLElement }}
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
            ref={imageRef}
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
              transition: initialZoomCalculated 
                ? "transform 0.05s linear, opacity 0.15s ease-in" 
                : "none",
              opacity: initialZoomCalculated ? 1 : 0,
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


