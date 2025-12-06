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
  const iframeRef = useRef<HTMLObjectElement>(null)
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
        // Using key prop on object element will force remount and reload
        setIsZoomed((prev) => !prev)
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
          <object
            key={`pdf-${isZoomed ? "zoomed" : "normal"}-${pdfPath}`}
            ref={iframeRef as React.RefObject<HTMLObjectElement>}
            data={pdfUrl}
            type="application/pdf"
            width="100%"
            height="100%"
            style={{
              border: "none",
            }}
          >
            <embed
              src={pdfUrl}
              type="application/pdf"
              width="100%"
              height="100%"
              style={{
                border: "none",
              }}
            />
            <div className="pdf-reader-empty">
              Your browser does not support PDFs. <a href={pdfUrl} target="_blank" rel="noopener noreferrer">Click here to download</a>
            </div>
          </object>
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

