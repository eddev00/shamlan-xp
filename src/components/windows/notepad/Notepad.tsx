import { useEffect, useRef, useState } from "react"
import { useWindows } from "../../../contexts/WindowContext"
import "./Notepad.css"
import "../file-explorer/FileExplorer.css"

export type NotepadPayload = {
  fileName?: string
  content?: string
  filePath?: string
}

type NotepadProps = {
  windowId: string
  payload?: NotepadPayload
}

const DEFAULT_FILE_NAME = "Untitled.txt"
const MIN_ZOOM = 0.5
const MAX_ZOOM = 2
const ZOOM_STEP = 0.1

export function Notepad({ windowId, payload }: NotepadProps) {
  const { closeWindow } = useWindows()
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [activeSubmenu, setActiveSubmenu] = useState<string | null>(null)
  const [wordWrap, setWordWrap] = useState(true)
  const [zoom, setZoom] = useState(1)
  const [fileName, setFileName] = useState(payload?.fileName || DEFAULT_FILE_NAME)
  const [content, setContent] = useState(payload?.content || "")
  const [hasChanges, setHasChanges] = useState(false)
  const editorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerText !== content) {
      editorRef.current.innerText = content
    }
  }, [content])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      const isInsideNotepad = target.closest(".notepad")
      const isInsideMenus = target.closest(".notepad .appmenus")

      if (!isInsideNotepad || !isInsideMenus) {
        setActiveMenu(null)
        setActiveSubmenu(null)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const closeMenus = () => {
    setActiveMenu(null)
    setActiveSubmenu(null)
  }

  const handleMenuToggle = (menuId: string) => {
    setActiveMenu((prev) => (prev === menuId ? null : menuId))
    setActiveSubmenu(null)
  }

  const handleMenuClick = (menuId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    handleMenuToggle(menuId)
  }

  const handleSubmenuHover = (submenuId: string) => {
    if (activeMenu) {
      setActiveSubmenu(submenuId)
    }
  }

  const placeCaretAtEnd = () => {
    if (!editorRef.current) return
    const range = document.createRange()
    range.selectNodeContents(editorRef.current)
    range.collapse(false)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
  }

  const handleEditorInput = () => {
    if (!editorRef.current) return
    setContent(editorRef.current.innerText)
    setHasChanges(true)
  }

  const insertTimestamp = () => {
    const timestamp = new Date().toLocaleString()
    setContent((prev) => {
      const next = prev
        ? `${prev}${prev.endsWith("\n") ? "" : "\n"}${timestamp}`
        : timestamp
      requestAnimationFrame(() => {
        editorRef.current?.focus()
        placeCaretAtEnd()
      })
      return next
    })
  }

  const selectAllContent = () => {
    if (!editorRef.current) return
    const selection = window.getSelection()
    const range = document.createRange()
    range.selectNodeContents(editorRef.current)
    selection?.removeAllRanges()
    selection?.addRange(range)
  }

  const handleMenuAction = (action?: string) => {
    if (!action) return
    switch (action) {
      case "new":
        setFileName(DEFAULT_FILE_NAME)
        setContent("")
        setHasChanges(false)
        break
      case "open":
      case "save":
      case "saveas":
      case "pagesetup":
      case "print":
      case "undo":
      case "cut":
      case "copy":
      case "paste":
      case "delete":
      case "find":
      case "findnext":
      case "replace":
      case "goto":
      case "statusbar":
      case "font":
      case "help-view":
      case "help-about":
        // console.info(`Notepad action "${action}" not implemented.`)
        break
      case "exit":
        closeWindow(windowId)
        break
      case "wordwrap":
        setWordWrap((prev) => !prev)
        break
      case "selectall":
        selectAllContent()
        break
      case "datetime":
        insertTimestamp()
        break
      case "zoom-in":
        setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))))
        break
      case "zoom-out":
        setZoom((prev) => Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2))))
        break
      case "zoom-reset":
        setZoom(1)
        break
      default:
        break
    }
    closeMenus()
  }

  const zoomPercent = Math.round(zoom * 100)

  return (
    <appcontentholder className="notepad">
      <appnavigation className="rich">
        <ul className="appmenus">
          <li onClick={(e) => handleMenuClick("file", e)}>
            File
            <ul className={`submenu ${activeMenu === "file" ? "visible" : ""}`}>
              <li data-action="new" onClick={() => handleMenuAction("new")}>
                <span>New</span>
              </li>
              <li data-action="open" onClick={() => handleMenuAction("open")}>
                <span>Open...</span>
              </li>
              <li data-action="save" onClick={() => handleMenuAction("save")}>
                <span>Save</span>
              </li>
              <li data-action="saveas" onClick={() => handleMenuAction("saveas")}>
                <span>Save As...</span>
              </li>
              <li className="divider" />
              <li
                data-action="pagesetup"
                className="disabled"
                onClick={() => handleMenuAction("pagesetup")}
              >
                <span>Page Setup...</span>
              </li>
              <li
                data-action="print"
                className="disabled"
                onClick={() => handleMenuAction("print")}
              >
                <span>Print...</span>
              </li>
              <li className="divider" />
              <li data-action="exit" onClick={() => handleMenuAction("exit")}>
                <span>Exit</span>
              </li>
            </ul>
          </li>
          <li onClick={(e) => handleMenuClick("edit", e)}>
            Edit
            <ul className={`submenu ${activeMenu === "edit" ? "visible" : ""}`}>
              <li
                data-action="undo"
                className="disabled"
                onClick={() => handleMenuAction("undo")}
              >
                <span>Undo</span>
              </li>
              <li className="divider" />
              <li
                data-action="cut"
                className="disabled"
                onClick={() => handleMenuAction("cut")}
              >
                <span>Cut</span>
              </li>
              <li
                data-action="copy"
                className="disabled"
                onClick={() => handleMenuAction("copy")}
              >
                <span>Copy</span>
              </li>
              <li
                data-action="paste"
                className="disabled"
                onClick={() => handleMenuAction("paste")}
              >
                <span>Paste</span>
              </li>
              <li
                data-action="delete"
                className="disabled"
                onClick={() => handleMenuAction("delete")}
              >
                <span>Delete</span>
              </li>
              <li className="divider" />
              <li
                data-action="find"
                className="disabled"
                onClick={() => handleMenuAction("find")}
              >
                <span>Find...</span>
              </li>
              <li
                data-action="findnext"
                className="disabled"
                onClick={() => handleMenuAction("findnext")}
              >
                <span>Find Next</span>
              </li>
              <li
                data-action="replace"
                className="disabled"
                onClick={() => handleMenuAction("replace")}
              >
                <span>Replace...</span>
              </li>
              <li
                data-action="goto"
                className="disabled"
                onClick={() => handleMenuAction("goto")}
              >
                <span>Go To...</span>
              </li>
              <li className="divider" />
              <li data-action="selectall" onClick={() => handleMenuAction("selectall")}>
                <span>Select All</span>
              </li>
              <li data-action="datetime" onClick={() => handleMenuAction("datetime")}>
                <span>Time/Date</span>
              </li>
            </ul>
          </li>
          <li onClick={(e) => handleMenuClick("format", e)}>
            Format
            <ul className={`submenu ${activeMenu === "format" ? "visible" : ""}`}>
              <li data-action="wordwrap" onClick={() => handleMenuAction("wordwrap")}>
                <span>{wordWrap ? "✓ " : ""}Word Wrap</span>
              </li>
              <li
                data-action="font"
                className="disabled"
                onClick={() => handleMenuAction("font")}
              >
                <span>Font...</span>
              </li>
            </ul>
          </li>
          <li onClick={(e) => handleMenuClick("view", e)}>
            View
            <ul className={`submenu ${activeMenu === "view" ? "visible" : ""}`}>
              <li
                className="submenuholder"
                onMouseEnter={() => handleSubmenuHover("zoom")}
              >
                <span>Zoom</span>
                <ul className={`submenu ${activeSubmenu === "zoom" ? "visible" : ""}`}>
                  <li data-action="zoom-in" onClick={() => handleMenuAction("zoom-in")}>
                    <span>Zoom In</span>
                  </li>
                  <li data-action="zoom-out" onClick={() => handleMenuAction("zoom-out")}>
                    <span>Zoom Out</span>
                  </li>
                  <li
                    data-action="zoom-reset"
                    onClick={() => handleMenuAction("zoom-reset")}
                  >
                    <span>Restore Default Zoom ({zoomPercent}%)</span>
                  </li>
                </ul>
              </li>
              <li
                data-action="statusbar"
                className="disabled"
                onClick={() => handleMenuAction("statusbar")}
              >
                <span>Status Bar</span>
              </li>
            </ul>
          </li>
          <li className="disabled" onClick={(e) => handleMenuClick("help", e)}>
            Help
            <ul className={`submenu ${activeMenu === "help" ? "visible" : ""}`}>
              <li
                data-action="help-view"
                className="disabled"
                onClick={() => handleMenuAction("help-view")}
              >
                <span>Help Topics</span>
              </li>
              <li className="divider" />
              <li
                data-action="help-about"
                className="disabled"
                onClick={() => handleMenuAction("help-about")}
              >
                <span>About Notepad</span>
              </li>
            </ul>
          </li>
        </ul>
        <div className="navflag"></div>
      </appnavigation>
      <div className="notepad-editor-wrapper">
        <div
          role="textbox"
          aria-label="Notepad editor"
          ref={editorRef}
          className={`notepad-editor ${wordWrap ? "wrap" : "nowrap"}`}
          contentEditable
          suppressContentEditableWarning
          spellCheck={false}
          onInput={handleEditorInput}
          style={{ zoom }}
        />
      </div>
      <statusbar className="notepad-status">
        <span>{hasChanges ? "*" : ""}{fileName}</span>
        {payload?.filePath && <span>{payload.filePath}</span>}
        <span>{zoomPercent}%</span>
      </statusbar>
    </appcontentholder>
  )
}

