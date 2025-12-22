import { useState, useRef, useEffect } from "react"
import { useWindows } from "../../../contexts/WindowContext"
import "./Contact.css"
import "../file-explorer/FileExplorer.css"

type ContactProps = {
  windowId: string
}

export function Contact({ windowId }: ContactProps) {
  const { closeWindow, minimizeWindow, maximizeWindow } = useWindows()
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    from: "",
    subject: "",
    message: "",
  })
  const menuRefs = useRef<Record<string, HTMLUListElement | null>>({})

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (activeMenu) {
        const menuElement = menuRefs.current[activeMenu]
        if (menuElement && !menuElement.contains(event.target as Node)) {
          setActiveMenu(null)
        }
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [activeMenu])

  const handleMenuClick = (menuId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setActiveMenu(activeMenu === menuId ? null : menuId)
  }

  const handleMenuOptionClick = (action?: string) => {
    setActiveMenu(null)
    if (action === "close") {
      closeWindow(windowId)
    } else if (action === "maximizeWindow") {
      maximizeWindow(windowId)
    } else if (action === "minimizeWindow") {
      minimizeWindow(windowId)
    }
  }

  const handleToolbarAction = (action: string) => {
    switch (action) {
      case "sendMessage":
        if (formData.from && formData.subject && formData.message) {
          // In a real implementation, you would send this data to a server
          alert(
            `Message would be sent:\n\nTo: Shamlan\nFrom: ${formData.from}\nSubject: ${formData.subject}\n\n${formData.message}`
          )
        } else {
          alert("Please fill in all fields before sending.")
        }
        break
      case "newMessage":
        setFormData({ from: "", subject: "", message: "" })
        break
      case "openExternalLink":
        // This will be handled by data attributes
        break
      default:
        break
    }
  }

  const handleToolbarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.currentTarget
    const action = target.getAttribute("data-action")
    const urlToOpen = target.getAttribute("data-url-to-open")
    
    if (action === "openExternalLink" && urlToOpen) {
      window.open(urlToOpen, "_blank", "noopener,noreferrer")
    } else if (action) {
      handleToolbarAction(action)
    }
  }

  return (
    <div className="contact-window">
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
          <li className="disabled">
            Edit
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
                onClick={() => handleMenuOptionClick("maximizeWindow")}
              >
                <span>Maximize</span>
              </li>
              <li
                onClick={() => handleMenuOptionClick("minimizeWindow")}
              >
                <span>Minimize</span>
              </li>
            </ul>
          </li>
          <li className="disabled">
            Tools
          </li>
          <li className="disabled">
            Help
          </li>
        </ul>
        <div className="navflag"></div>
      </appnavigation>

      <div className="toolbar-container">
          <div className="toolbar-row">
            <div
              className={`toolbar-button send ${formData.from && formData.subject && formData.message ? "" : "disabled"}`}
              data-action="sendMessage"
              onClick={handleToolbarClick}
            >
              <img
                decoding="async"
                loading="lazy"
                alt="send"
                width="25"
                height="25"
                src="./assets/gui/contact/send.webp"
              />
              <span>Send Message</span>
            </div>
            <div
              className="toolbar-button new"
              data-action="newMessage"
              onClick={handleToolbarClick}
            >
              <img
                decoding="async"
                loading="lazy"
                alt="new"
                width="25"
                height="25"
                src="./assets/gui/contact/new.webp"
              />
              <span>New Message</span>
            </div>
            <div className="vertical_line"></div>
            <div className="toolbar-button cut disabled">
              <img
                decoding="async"
                loading="lazy"
                alt="cut"
                width="25"
                height="25"
                src="./assets/gui/contact/cut.webp"
              />
            </div>
            <div className="toolbar-button copy disabled">
              <img
                decoding="async"
                loading="lazy"
                alt="copy"
                width="25"
                height="25"
                src="./assets/gui/contact/copy.webp"
              />
            </div>
            <div className="toolbar-button paste disabled">
              <img
                decoding="async"
                loading="lazy"
                alt="paste"
                width="25"
                height="25"
                src="./assets/gui/contact/paste.webp"
              />
            </div>
            <div className="vertical_line"></div>
            <div
              className="toolbar-button social linkedin"
              data-action="openExternalLink"
              data-url-to-open="https://ae.linkedin.com/in/shamlan-alameri"
              title="View on LinkedIn"
              aria-label="View on LinkedIn"
              data-social-key="linkedin"
              onClick={handleToolbarClick}
            >
              <img
                decoding="async"
                loading="lazy"
                alt="LinkedIn"
                width="25"
                height="25"
                src="./assets/gui/contact/linkedin.webp"
              />
              <span>LinkedIn</span>
            </div>
          </div>
        </div>

        <div className="contact-content" style={{ position: "relative", height: "calc(100% - 70px)" }}>
          <div className="content-wrapper">
            <div className="field">
              <label htmlFor="contact-to">To:</label>
              <input
                type="text"
                className="input readonly"
                id="contact-to"
                value="Shamlan"
                readOnly
              />
            </div>
            <div className="field">
              <label htmlFor="contact-from">From:</label>
              <input
                type="text"
                className="input"
                id="contact-from"
                placeholder="Your email address"
                value={formData.from}
                onChange={(e) => setFormData({ ...formData, from: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="contact-subject">Subject:</label>
              <input
                type="text"
                className="input"
                id="contact-subject"
                placeholder="Subject of your message"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              />
            </div>
            <textarea
              className="textarea"
              id="contact-message"
              placeholder="Write your message here"
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            />
          </div>
        </div>

      <div
        className="start-menu-content-click-overlay"
        style={{ display: "none", pointerEvents: "none" }}
      />

      <div className="status-bar">
        <p className="status-bar-field">Compose a message to Shamlan</p>
      </div>
    </div>
  )
}

