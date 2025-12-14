import { useState, useRef, useEffect } from "react"
import { useWindows } from "../../../contexts/WindowContext"
import "./PDFReader.css"
import "../file-explorer/FileExplorer.css"

export type PDFReaderPayload = {
  pdfPath: string
  fileName: string
}

type PDFReaderProps = {
  windowId: string
  payload?: PDFReaderPayload
}

export function PDFReader({ windowId, payload }: PDFReaderProps) {
  const { closeWindow } = useWindows()
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [activeSubmenu, setActiveSubmenu] = useState<string | null>(null)
  const [isZoomed, setIsZoomed] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isZoomChanging, setIsZoomChanging] = useState(false)
  const iframeRef = useRef<HTMLObjectElement>(null)
  const embedRef = useRef<HTMLEmbedElement>(null)
  const menuRefs = useRef<Record<string, HTMLUListElement | null>>({})

  const pdfPath = payload?.pdfPath || ""
  const fileName = payload?.fileName || "Untitled.pdf"

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (activeMenu) {
        const menuElement = menuRefs.current[activeMenu]
        if (menuElement && !menuElement.contains(event.target as Node)) {
          setActiveMenu(null)
          setActiveSubmenu(null)
        }
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [activeMenu])

  useEffect(() => {
    // Reset loading state only when PDF path changes (not on zoom)
    if (pdfPath && !isZoomChanging) {
      // Only show loading overlay when PDF path changes, not during zoom changes
      setIsLoading(true)
      
      let isCleanedUp = false
      let checksPerformed = 0
      let checkInterval: ReturnType<typeof setInterval> | null = null
      let loadEventFired = false
      
      // Hide loading faster - start checking sooner and check more frequently
      const checkPdfLoaded = () => {
        if (isCleanedUp) return false
        checksPerformed++
        
        const objectElement = iframeRef.current
        if (!objectElement) return false
        
        try {
          // Check if object has loaded content - try multiple detection methods
          let hasContent = false
          
          // Method 1: Check contentDocument (works in some browsers)
          try {
            if (objectElement.contentDocument?.body) {
              hasContent = objectElement.contentDocument.body.children.length > 0 ||
                           objectElement.contentDocument.body.innerHTML.trim().length > 0
            }
          } catch (e) {
            // Cross-origin or security error, expected
          }
          
          // Method 2: Check contentWindow (alternative method)
          if (!hasContent) {
            try {
              if (objectElement.contentWindow?.document?.body) {
                hasContent = objectElement.contentWindow.document.body.children.length > 0
              }
            } catch (e) {
              // Cross-origin or security error, expected
            }
          }
          
          // Method 3: Check if element has dimensions (faster fallback)
          // Reduced threshold - if it has dimensions, likely loaded
          if (!hasContent && objectElement.offsetHeight > 50 && objectElement.offsetWidth > 50) {
            hasContent = checksPerformed > 2 // Only need 2 checks (~200ms)
          }
          
          if (hasContent || loadEventFired) {
            if (checkInterval) clearInterval(checkInterval)
            setIsLoading(false)
            return true
          }
        } catch (e) {
          // Any other errors, ignore
        }
        
        // Stop checking after reasonable attempts (reduced from 30 to 15 = 3 seconds max)
        if (checksPerformed >= 15) {
          if (checkInterval) clearInterval(checkInterval)
          setIsLoading(false)
          return true
        }
        
        return false
      }
      
      // Start checking much sooner - only wait 200ms instead of 800ms
      const startDelay = setTimeout(() => {
        if (isCleanedUp) return
        
        // Check immediately first time
        if (checkPdfLoaded()) return
        
        // Poll more frequently - every 100ms instead of 200ms for faster detection
        checkInterval = setInterval(() => {
          checkPdfLoaded()
        }, 100)
      }, 200)

      // Also listen for load event which might fire before our checks
      const objectElement = iframeRef.current
      const handleLoad = () => {
        loadEventFired = true
        setIsLoading(false)
      }
      
      if (objectElement) {
        objectElement.addEventListener('load', handleLoad)
      }

      return () => {
        isCleanedUp = true
        clearTimeout(startDelay)
        if (checkInterval) clearInterval(checkInterval)
        if (objectElement) {
          objectElement.removeEventListener('load', handleLoad)
        }
      }
    } else {
      setIsLoading(false)
    }
    // Only trigger on pdfPath change, not isZoomed - zoom is handled manually
  }, [pdfPath])

  const handlePdfLoad = () => {
    // If load event fires, hide immediately - don't wait
    // The PDF viewer will handle rendering
    if (!isZoomChanging) {
      setIsLoading(false)
    }
  }

  const handlePdfError = () => {
    setIsLoading(false)
  }

  const handleMenuClick = (menuId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setActiveMenu(activeMenu === menuId ? null : menuId)
    setActiveSubmenu(null)
  }

  const handleSubmenuHover = (submenuId: string) => {
    if (activeMenu) {
      setActiveSubmenu(submenuId)
    }
  }

  const handleMenuOptionClick = (action?: string) => {
    setActiveMenu(null)
    setActiveSubmenu(null)
    if (action === "close") {
      closeWindow(windowId)
    }
  }

  const handleToolbarAction = (action: string) => {
    switch (action) {
      case "toggleZoom":
        // Toggle between page-fit (normal) and 125% (zoomed)
        setIsZoomChanging(true)
        const newZoomed = !isZoomed
        
        // Update the zoom state
        setIsZoomed(newZoomed)
        
        // Update the object/embed data/src without remounting
        // This will cause the PDF to reload with new zoom, but without React remounting
        if (iframeRef.current && pdfPath) {
          const zoomParam = newZoomed ? 125 : "page-fit"
          const newUrl = `${pdfPath}#toolbar=0&zoom=${zoomParam}`
          
          // Force reload by clearing and setting data
          iframeRef.current.data = ""
          setTimeout(() => {
            if (iframeRef.current) {
              iframeRef.current.data = newUrl
            }
            // Update embed if it exists
            if (embedRef.current) {
              embedRef.current.src = newUrl
            }
          }, 10)
        }
        
        // Reset zoom changing flag after zoom completes
        setTimeout(() => {
          setIsZoomChanging(false)
        }, 500)
        break
      case "saveResume":
        // Save functionality - could trigger download
        if (pdfPath) {
          const link = document.createElement("a")
          link.href = pdfPath
          link.download = fileName
          link.click()
        }
        break
      case "openContact":
        // Open contact window or navigate
        window.open("mailto:contact@example.com", "_blank")
        break
      default:
        break
    }
  }

  // Get zoom parameter - use "page-fit" for normal view, 125% for zoomed
  const zoomParam = isZoomed ? 125 : "page-fit"
  const pdfUrl = pdfPath ? `${pdfPath}#toolbar=0&zoom=${zoomParam}` : ""

  return (
    <div className="pdf-reader">
      <appnavigation className="rich">
        <ul className="appmenus">
          <li onClick={(e) => handleMenuClick("file", e)}>
            File
            <ul
              className={`submenu ${activeMenu === "file" ? "visible" : ""}`}
              ref={(el) => {
                menuRefs.current["file"] = el
              }}
            >
              <li className="divider"></li>
              <li onClick={() => handleMenuOptionClick("close")}>
                <span>Close</span>
              </li>
            </ul>
          </li>
          <li onClick={(e) => handleMenuClick("view", e)}>
            View
            <ul
              className={`submenu ${activeMenu === "view" ? "visible" : ""}`}
              ref={(el) => {
                menuRefs.current["view"] = el
              }}
            >
              <li
                className="submenuholder disabled"
                onMouseEnter={() => handleSubmenuHover("toolbars")}
              >
                <span>Toolbars</span>
                <ul
                  className={`submenu ${
                    activeSubmenu === "toolbars" ? "visible" : ""
                  }`}
                >
                  <li className="disabled">
                    <span>Standard Buttons</span>
                  </li>
                  <li className="disabled">
                    <span>Address Bar</span>
                  </li>
                </ul>
              </li>
              <li className="disabled">
                <span>Status Bar</span>
              </li>
              <li className="divider"></li>
              <li className="disabled">
                <span>Refresh</span>
              </li>
            </ul>
          </li>
          <li className="disabled">
            Help
            <ul
              className={`submenu ${activeMenu === "help" ? "visible" : ""}`}
              ref={(el) => {
                menuRefs.current["help"] = el
              }}
            >
              <li className="disabled">
                <span>Help and About Center</span>
              </li>
            </ul>
          </li>
        </ul>
        <div className="navflag"></div>
      </appnavigation>

      <div className="toolbar-container">
        <div className="toolbar-row">
          <div
            className="toolbar-button zoom"
            data-action="toggleZoom"
            onClick={() => handleToolbarAction("toggleZoom")}
          >
            <img
              decoding="async"
              loading="lazy"
              alt="zoom"
              width="25"
              height="25"
              src="./assets/gui/pdf-viewer/search.webp"
            />
            <span>Zoom</span>
          </div>
          <div
            className="toolbar-button save"
            data-action="saveResume"
            onClick={() => handleToolbarAction("saveResume")}
          >
            <img
              decoding="async"
              loading="lazy"
              alt="save"
              width="25"
              height="25"
              src="./assets/gui/pdf-viewer/save.webp"
            />
            <span>Save</span>
          </div>
          <div className="vertical_line"></div>
          <div className="toolbar-button print disabled">
            <img
              decoding="async"
              loading="lazy"
              alt="print"
              width="25"
              height="25"
              src="./assets/gui/pdf-viewer/print.webp"
            />
            <span>Print</span>
          </div>
          <div className="vertical_line"></div>
          <div
            className="toolbar-button email"
            data-action="openContact"
            onClick={() => handleToolbarAction("openContact")}
          >
            <img
              decoding="async"
              loading="lazy"
              alt="email"
              width="25"
              height="25"
              src="./assets/gui/pdf-viewer/contact.webp"
            />
            <span>Contact Me</span>
          </div>
        </div>
      </div>

      <div className="iframe-container" style={{ position: "relative", height: "calc(100% - 93px)" }}>
        {pdfUrl ? (
          <>
            <object
              key={`pdf-${pdfPath}`}
              ref={iframeRef as React.RefObject<HTMLObjectElement>}
              data={pdfUrl}
              type="application/pdf"
              width="100%"
              height="100%"
              style={{
                border: "none",
              }}
              onLoad={handlePdfLoad}
              onError={handlePdfError}
            >
              <embed
                ref={embedRef}
                src={pdfUrl}
                type="application/pdf"
                width="100%"
                height="100%"
                style={{
                  border: "none",
                }}
                onLoad={handlePdfLoad}
                onError={handlePdfError}
              />
              <div className="pdf-reader-empty">
                Your browser does not support PDFs. <a href={pdfUrl} target="_blank" rel="noopener noreferrer">Click here to download</a>
              </div>
            </object>
            {/* Suppress loading overlay during zoom changes to avoid flickering */}
            <div
              className={`pdf-loading-overlay ${isLoading && !isZoomChanging ? 'visible' : 'hidden'}`}
            >
              <div className="pdf-loading-overlay-content">
                <img
                  src="/assets/gui/LoadingIndicators-hourglass.gif"
                  alt="Loading"
                />
                <span>Loading PDF...</span>
              </div>
            </div>
          </>
        ) : (
          <div className="pdf-reader-empty">
            No PDF file to display.
          </div>
        )}
        <div
          className="iframe-overlay"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            display: "none",
          }}
        />
      </div>

      <div
        className="start-menu-content-click-overlay"
        style={{ display: "none", pointerEvents: "none" }}
      />

      <div className="status-bar">
        <p className="status-bar-field">Click to zoom, then drag to view other areas</p>
      </div>
    </div>
  )
}

