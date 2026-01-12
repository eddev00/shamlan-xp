import { useState, useRef, useEffect } from "react"
import { useWindows } from "../../../contexts/WindowContext"
import { getSocialLinksConfig, initializeSocialLinksConfig } from "../../../config/socialLinksConfig"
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
  const [contactEmail, setContactEmail] = useState<string>("Shamlan")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const menuRefs = useRef<Record<string, HTMLUListElement | null>>({})

  // Fetch contact email from Sanity on mount
  useEffect(() => {
    const fetchContactEmail = async () => {
      try {
        await initializeSocialLinksConfig()
        const config = getSocialLinksConfig()
        if (config.contactEmail) {
          setContactEmail(config.contactEmail)
        }
      } catch (error) {
        console.error("Failed to fetch contact email:", error)
        // Keep default "Shamlan" if fetch fails
      }
    }
    fetchContactEmail()
  }, [])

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

  const handleToolbarAction = async (action: string) => {
    switch (action) {
      case "sendMessage":
        if (formData.from && formData.subject && formData.message) {
          await submitContactForm()
        } else {
          setSubmitStatus({ type: "error", message: "Please fill in all fields before sending." })
          setTimeout(() => setSubmitStatus(null), 3000)
        }
        break
      case "newMessage":
        setFormData({ from: "", subject: "", message: "" })
        setSubmitStatus(null)
        break
      case "openExternalLink":
        // This will be handled by data attributes
        break
      default:
        break
    }
  }

  const submitContactForm = async () => {
    // Validate that contact email is configured and is a valid email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!contactEmail || contactEmail === "Shamlan" || !emailRegex.test(contactEmail)) {
      setSubmitStatus({ type: "error", message: "Contact email not configured. Please set it in Sanity CMS." })
      setTimeout(() => setSubmitStatus(null), 3000)
      return
    }

    setIsSubmitting(true)
    setSubmitStatus(null)

    try {
      // On Cloudflare Pages, API routes are served from the same domain
      // In dev, use proxy; in production, use relative path
      const apiUrl = "/api/contact"

      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: formData.from,
          to: contactEmail,
          subject: formData.subject,
          message: formData.message,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }))
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      setSubmitStatus({ type: "success", message: data.message || "Message sent successfully!" })
      
      // Clear form after successful submission
      setTimeout(() => {
        setFormData({ from: "", subject: "", message: "" })
        setSubmitStatus(null)
      }, 2000)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to send message. Please try again."
      setSubmitStatus({ type: "error", message: errorMessage })
      setTimeout(() => setSubmitStatus(null), 5000)
    } finally {
      setIsSubmitting(false)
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
              className={`toolbar-button send ${formData.from && formData.subject && formData.message && !isSubmitting ? "" : "disabled"}`}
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
                value={contactEmail}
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
            {submitStatus && (
              <div
                style={{
                  marginTop: "8px",
                  padding: "8px",
                  borderRadius: "2px",
                  backgroundColor: submitStatus.type === "success" ? "#d4edda" : "#f8d7da",
                  color: submitStatus.type === "success" ? "#155724" : "#721c24",
                  fontSize: "11px",
                  border: `1px solid ${submitStatus.type === "success" ? "#c3e6cb" : "#f5c6cb"}`,
                }}
              >
                {submitStatus.message}
              </div>
            )}
          </div>
        </div>

      <div
        className="start-menu-content-click-overlay"
        style={{ display: "none", pointerEvents: "none" }}
      />

      <div className="status-bar">
        <p className="status-bar-field">
          {isSubmitting 
            ? "Sending message..." 
            : submitStatus 
              ? submitStatus.message 
              : `Compose a message to ${contactEmail}`}
        </p>
      </div>
    </div>
  )
}

