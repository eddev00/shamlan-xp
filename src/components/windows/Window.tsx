import { useState, useRef, useEffect } from 'react'
import type { TouchEvent as ReactTouchEvent } from 'react'
import { default as Draggable } from 'react-draggable'
import type { DraggableData } from 'react-draggable'
import type { WindowState } from '../../contexts/WindowContext'
import { useWindows } from '../../contexts/WindowContext'
import { PropertiesWindowContent } from './properties/PropertiesWindowContent'
import { FileExplorer } from './file-explorer/FileExplorer'
import { Notepad, type NotepadPayload } from './notepad/Notepad'
import { Minesweeper } from './minesweeper/Minesweeper'
import { Paint } from './paint/Paint'
import { ImageViewer, type ImageViewerPayload } from './image-viewer/ImageViewer'
import { PDFReader, type PDFReaderPayload } from './pdf-reader/PDFReader'
import { Contact } from './contact/Contact'
import { WMP } from './media-player/WMP'
import { MSN } from './msn/MSN'
import CMD from './cmd/CMD'
import { InternetExplorer } from './internet-explorer/InternetExplorer'
import { XPErrorDialog, type XPErrorDialogPayload } from './XPErrorDialog'
import { XPInformationDialog, type XPInformationDialogPayload } from './XPInformationDialog'
import '../../styles/gui/window.css'
import '../../styles/gui/windowBars.css'

type WindowProps = {
  window: WindowState
}

export function Window({ window }: WindowProps) {
  const {
    windows,
    closeWindow,
    minimizeWindow,
    maximizeWindow,
    restoreWindow,
    focusWindow,
    updateWindowPosition,
    updateWindowSize,
    getActiveWindow,
  } = useWindows()

  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [resizeDirection, setResizeDirection] = useState<string | null>(null)
  const [showPinballOverlay, setShowPinballOverlay] = useState(
    () => window.program === 'pinball'
  )
  // const [menuPositions, setMenuPositions] = useState<Record<string, { top: number; left: number }>>({})
  const windowRef = useRef<HTMLDivElement>(null)
  const menuRefs = useRef<Record<string, HTMLDivElement | null>>({})
  // const menuItemRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const resizeStartRef = useRef<{
    x: number
    y: number
    width: number
    height: number
    left: number
    top: number
  } | null>(null)

  const MIN_WIDTH = 480
  const MIN_HEIGHT = 540

  // Check if screen width is less than 450px - disable restore on small screens
  const getScreenWidth = () => {
    return globalThis.window.innerWidth || globalThis.window.screen?.width || 0
  }
  // Check for small screen: < 450px for general, < 640px for MSN
  const [isSmallScreen, setIsSmallScreen] = useState(() => {
    const width = getScreenWidth()
    // For MSN programs, check if < 640px
    if (window.program === 'about' || window.program === 'messenger' || window.program === 'msn') {
      return width < 640
    }
    return width < 450
  })
  
  // Only Minesweeper, error/information dialogs, and properties window are fixed-size; Pinball window can be resized
  // MSN on small screens (< 640px) should not be resizable
  const isFixedSizeProgram =
    window.program === 'minesweeper' || window.program === 'error-dialog' || window.program === 'information-dialog' || window.program === 'mycomputer-properties'
  const isMSNProgram = window.program === 'about' || window.program === 'messenger' || window.program === 'msn'
  const isMSNOnSmallScreen = isMSNProgram && isSmallScreen
  const isResizable = !isFixedSizeProgram && !isMSNOnSmallScreen
  const effectiveMinHeight =
    window.program === 'about' ||
    window.program === 'messenger' ||
    window.program === 'msn'
      ? 500 // Match Media Player height
      : window.program === 'mycomputer-properties'
      ? 640 // 100px taller than default MIN_HEIGHT
      : window.program === 'pinball'
      ? 458
      : MIN_HEIGHT
  const effectiveMinWidth = 
    (window.program === 'about' || window.program === 'messenger' || window.program === 'msn') 
      ? 640 
      : window.program === 'projects'
      ? 864
      : MIN_WIDTH
  const [screenDimensions, setScreenDimensions] = useState(() => ({
    width: globalThis.window.innerWidth,
    height: globalThis.window.innerHeight,
  }))

  useEffect(() => {
    const handleResize = () => {
      const width = getScreenWidth()
      // For MSN programs, check if < 640px, otherwise < 450px
      if (window.program === 'about' || window.program === 'messenger' || window.program === 'msn') {
        setIsSmallScreen(width < 640)
      } else {
        setIsSmallScreen(width < 450)
      }
      setScreenDimensions({
        width: globalThis.window.innerWidth,
        height: globalThis.window.innerHeight,
      })
    }
    globalThis.window.addEventListener('resize', handleResize)
    return () => globalThis.window.removeEventListener('resize', handleResize)
  }, [window.program])

  // Force maximize on small screens when window is created or screen size changes
  // Exempt Minesweeper from this constraint
  useEffect(() => {
    if (isSmallScreen && !window.maximized && !isFixedSizeProgram) {
      maximizeWindow(window.id)
    }
  }, [isSmallScreen, window.maximized, window.id, maximizeWindow, isFixedSizeProgram])

  // Enforce minimum dimensions on initial render and when dimensions change
  useEffect(() => {
    if (window.maximized || isFixedSizeProgram) return
    
    // Calculate responsive min dimensions using current screen dimensions
    const taskbarHeight = 30
    const screenWidth = screenDimensions.width || globalThis.window.innerWidth || 1920
    const screenHeight = screenDimensions.height || globalThis.window.innerHeight || 1080
    const availableW = screenWidth
    const availableH = screenHeight - taskbarHeight
    const requiredMinW = Math.min(effectiveMinWidth, availableW)
    const requiredMinH = Math.min(effectiveMinHeight, availableH)
    
    // If current dimensions are below minimum, update them
    if (window.width < requiredMinW || window.height < requiredMinH) {
      const newWidth = Math.max(window.width, requiredMinW)
      const newHeight = Math.max(window.height, requiredMinH)
      updateWindowSize(window.id, newWidth, newHeight)
    }
  }, [window.id, window.width, window.height, window.maximized, isFixedSizeProgram, effectiveMinWidth, effectiveMinHeight, updateWindowSize, screenDimensions.width, screenDimensions.height])

  // Calculate responsive min dimensions that don't exceed screen size
  const taskbarHeight = 30
  const maxAvailableWidth = screenDimensions.width
  const maxAvailableHeight = screenDimensions.height - taskbarHeight
  // For MSN on small screens (< 640px), remove min width constraint and use full width
  const responsiveMinWidth = isMSNOnSmallScreen ? 0 : Math.min(effectiveMinWidth, maxAvailableWidth)
  const responsiveMinHeight = Math.min(effectiveMinHeight, maxAvailableHeight)

  const activeWindow = getActiveWindow()
  const isActive = activeWindow?.id === window.id && !window.minimized
  
  // Find the always-on-top information dialog and check if this window is the blocked game window
  const alwaysOnTopWindow = windows.find((w) => w.alwaysOnTop && !w.minimized)
  const informationDialogPayload = alwaysOnTopWindow?.payload as XPInformationDialogPayload | undefined
  const blockedGameWindowId = informationDialogPayload?.gameWindowId
  // Only block pointer events on the specific game window that's blocked by the information dialog
  const shouldBlockPointerEvents = blockedGameWindowId === window.id && !window.alwaysOnTop
  // Only prevent focusing the blocked game window, allow all other windows to be focused
  const canFocus = !shouldBlockPointerEvents

  const handleClose = () => {
    closeWindow(window.id)
  }

  const handleMinimize = () => {
    minimizeWindow(window.id)
  }

  const handleMaximize = () => {
    if (isFixedSizeProgram) return // Disable maximize for fixed-size programs
    if (isSmallScreen) return // Disable restore on small screens
    if (window.maximized) {
      restoreWindow(window.id)
    } else {
      maximizeWindow(window.id)
    }
  }

  // Touch event handlers for tablet support
  const handleTouchStart = (e: ReactTouchEvent<HTMLButtonElement>, handler: () => void) => {
    e.preventDefault()
    e.stopPropagation()
    handler()
  }

  const handleTitleBarClick = () => {
    if (!window.maximized && canFocus) {
      focusWindow(window.id)
    }
  }

  const handleTitleBarDoubleClick = () => {
    handleMaximize()
  }

  // const handleMenuClick = (menuId: string) => {
  //   const menuItem = menuItemRefs.current[menuId]
  //   if (menuItem) {
  //     const rect = menuItem.getBoundingClientRect()
  //     const windowRect = windowRef.current?.getBoundingClientRect()
  //     if (windowRect) {
  //       setMenuPositions((prev) => ({
  //         ...prev,
  //         [menuId]: {
  //           top: rect.bottom - windowRect.top,
  //           left: rect.left - windowRect.left,
  //         },
  //       }))
  //     }
  //   }
  //   setActiveMenu(activeMenu === menuId ? null : menuId)
  // }

  // const handleMenuOptionClick = (action?: string) => {
  //   setActiveMenu(null)
  //   if (action === 'exitProgram') {
  //     handleClose()
  //   } else if (action === 'maximizeWindow') {
  //     handleMaximize()
  //   } else if (action === 'minimizeWindow') {
  //     handleMinimize()
  //   }
  // }

  const handleDragStart = () => {
    if (!window.maximized && canFocus) {
      setIsDragging(true)
      focusWindow(window.id)
    }
  }

  const handleDragStop = (_e: unknown, data: DraggableData) => {
    if (!window.maximized) {
      // Constrain window position to stay within screen bounds
      const currentWidth = window.width
      const currentHeight = window.height
      const maxX = Math.max(0, maxAvailableWidth - currentWidth)
      const maxY = Math.max(0, maxAvailableHeight - currentHeight)
      const constrainedX = Math.max(0, Math.min(data.x, maxX))
      const constrainedY = Math.max(0, Math.min(data.y, maxY))
      updateWindowPosition(window.id, constrainedX, constrainedY)
    }
    setIsDragging(false)
  }

  const handleWindowClick = (e: React.MouseEvent) => {
    // Only focus on left-click, not right-click
    // onClick events in React only fire on left-clicks, but we check button to be safe
    if ((e.button === undefined || e.button === 0) && canFocus) {
      focusWindow(window.id)
    }
  }

  const handleWindowMouseDown = (e: React.MouseEvent) => {
    // Only focus on left-click, prevent right-clicks from affecting focus
    if (e.button === 0 && canFocus) {
      focusWindow(window.id)
    }
  }

  const handleResizeStart = (direction: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (window.maximized || !isResizable || !canFocus) return

    focusWindow(window.id)
    setIsResizing(true)
    setResizeDirection(direction)

    const rect = windowRef.current?.getBoundingClientRect()
    if (rect) {
      resizeStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        width: window.width,
        height: window.height,
        left: window.x,
        top: window.y,
      }
    }
  }

  // Hide the initial pinball overlay after 1.5s (overlay starts "on" via initial state)
  useEffect(() => {
    if (window.program !== 'pinball') return
    if (!showPinballOverlay) return

    const timer = globalThis.setTimeout(() => {
      setShowPinballOverlay(false)
    }, 1500)

    return () => {
      globalThis.clearTimeout(timer)
    }
  }, [window.program, showPinballOverlay])

  useEffect(() => {
    if (!isResizing || !resizeDirection || !resizeStartRef.current) return

    const handleMouseMove = (e: MouseEvent) => {
      if (!resizeStartRef.current) return

      const deltaX = e.clientX - resizeStartRef.current.x
      const deltaY = e.clientY - resizeStartRef.current.y
      let newWidth = resizeStartRef.current.width
      let newHeight = resizeStartRef.current.height
      let newX = resizeStartRef.current.left
      let newY = resizeStartRef.current.top

      // Handle resize based on direction
      if (resizeDirection.includes('e')) {
        newWidth = Math.max(
          responsiveMinWidth,
          Math.min(
            resizeStartRef.current.width + deltaX,
            maxAvailableWidth - resizeStartRef.current.left
          )
        )
      }
      if (resizeDirection.includes('w')) {
        newWidth = Math.max(
          responsiveMinWidth,
          Math.min(
            resizeStartRef.current.width - deltaX,
            resizeStartRef.current.left + resizeStartRef.current.width
          )
        )
        newX = resizeStartRef.current.left + (resizeStartRef.current.width - newWidth)
      }
      if (resizeDirection.includes('s')) {
        newHeight = Math.max(
          responsiveMinHeight,
          Math.min(
            resizeStartRef.current.height + deltaY,
            maxAvailableHeight - resizeStartRef.current.top
          )
        )
      }
      if (resizeDirection.includes('n')) {
        newHeight = Math.max(
          responsiveMinHeight,
          Math.min(
            resizeStartRef.current.height - deltaY,
            resizeStartRef.current.top + resizeStartRef.current.height
          )
        )
        newY = resizeStartRef.current.top + (resizeStartRef.current.height - newHeight)
      }

      // Update window size and position
      updateWindowSize(window.id, newWidth, newHeight)
      if (resizeDirection.includes('w') || resizeDirection.includes('n')) {
        updateWindowPosition(window.id, newX, newY)
      }
    }

    const handleMouseUp = () => {
      setIsResizing(false)
      setResizeDirection(null)
      resizeStartRef.current = null
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing, resizeDirection, window.id, updateWindowSize, updateWindowPosition])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (activeMenu) {
        const menuElement = menuRefs.current[activeMenu]
        if (menuElement && !menuElement.contains(event.target as Node)) {
          setActiveMenu(null)
        }
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [activeMenu])

  // Check if this is a media player that needs max height constraint on small screens
  const isMediaPlayer = window.program === 'wmp' || window.program === 'mediaplayer'
  const mediaPlayerMaxHeight = isSmallScreen && window.maximized && isMediaPlayer ? 500 : undefined

  const windowStyle: React.CSSProperties = {
    width: window.maximized
      ? '100vw'
      : isMSNOnSmallScreen
      ? `${maxAvailableWidth}px` // Force full width for MSN on small screens
      : isFixedSizeProgram
      ? `${window.width}px` // Keep Minesweeper at its fixed width even on small screens
      : `${Math.max(responsiveMinWidth, Math.min(window.width, maxAvailableWidth))}px`,
    height: window.maximized
      ? isSmallScreen && isMediaPlayer
        ? '500px' // Media player max height on small screens
        : isFixedSizeProgram
        ? `${window.height}px` // Keep Minesweeper at its fixed height even when maximized on small screens
        : `calc(100vh - var(--taskbar-height, 30px))`
      : isFixedSizeProgram
      ? `${window.height}px` // Keep Minesweeper at its fixed height even on small screens
      : `${Math.max(responsiveMinHeight, Math.min(window.height, maxAvailableHeight))}px`,
    minWidth: isMSNOnSmallScreen ? 0 : (isFixedSizeProgram ? window.width : responsiveMinWidth),
    minHeight: isFixedSizeProgram ? window.height : responsiveMinHeight,
    maxWidth: isMSNOnSmallScreen 
      ? `${maxAvailableWidth}px` 
      : (isFixedSizeProgram 
        ? `${window.width}px` // Keep Minesweeper at its fixed width, don't constrain to screen
        : maxAvailableWidth),
    maxHeight: isFixedSizeProgram 
      ? `${window.height}px` // Keep Minesweeper at its fixed height, don't constrain to screen
      : mediaPlayerMaxHeight || maxAvailableHeight,
    position: 'absolute',
    ...(window.maximized && { left: 0, top: 0 }),
    transform: 'none',
    opacity: 1,
    display: 'flex',
    zIndex: window.zIndex,
  }

  return (
    <Draggable
      nodeRef={windowRef}
      disabled={window.maximized}
      position={window.maximized ? { x: 0, y: 0 } : { x: window.x, y: window.y }}
      onStart={handleDragStart}
      onStop={handleDragStop}
      handle={window.hideFrame && (window.program === 'wmp' || window.program === 'mediaplayer') ? '.wmp-drag-handle' : window.hideFrame && (window.program === 'about' || window.program === 'messenger' || window.program === 'msn') ? '.msn-drag-handle' : '.title-bar'}
    >
      <div
        ref={windowRef}
        className={`app-window ${isActive ? 'active' : ''} ${
          window.maximized ? 'maximized' : ''
        } ${window.minimized ? 'minimized' : ''} ${
          isDragging ? 'dragging-window' : ''
        } ${isResizing ? 'resizing-window' : ''} ${
          window.hideFrame ? 'frame-hidden' : ''
        }`}
        id={window.id}
        data-program={window.program}
        style={{
          ...windowStyle,
          ...(window.hideFrame && {
            backgroundColor: 'transparent',
            border: 'none',
            boxShadow: 'none',
          }),
          // Block pointer events on windows that are not the always-on-top window when one is open
          ...(shouldBlockPointerEvents && {
            pointerEvents: 'none',
          }),
        }}
        onClick={handleWindowClick}
        onMouseDown={handleWindowMouseDown}
      >
        <div
          className="window-inactive-mask"
          style={{ display: isActive ? 'none' : 'block' }}
        />

        {!window.hideFrame && (
          <div className="title-bar" onClick={handleTitleBarClick} onDoubleClick={handleTitleBarDoubleClick}>
          <div className="title-bar-left" style={{ minWidth: 0, flex: 1 }}>
            <div className="title-bar-icon">
              <img
                decoding="async"
                loading="lazy"
                src={window.icon}
                alt={window.title}
              />
            </div>
            <div
              className="title-bar-text"
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                minWidth: 0,
              }}
            >
              {window.title}
            </div>
          </div>
          <div className="title-bar-controls">
            {window.program !== 'error-dialog' && window.program !== 'information-dialog' && (
              <>
                <button
                  className="xp-button"
                  aria-label="Minimize"
                  data-action="minimize"
                  onClick={handleMinimize}
                  onTouchStart={(e) => handleTouchStart(e, handleMinimize)}
                />
                {!isFixedSizeProgram && (
                  <button
                    className="xp-button"
                    aria-label={window.maximized ? 'Restore' : 'Maximize'}
                    data-action="maximize"
                    onClick={handleMaximize}
                    onTouchStart={(e) => {
                      if (!isSmallScreen || !window.maximized) {
                        handleTouchStart(e, handleMaximize)
                      }
                    }}
                    disabled={isSmallScreen && window.maximized || isFixedSizeProgram}
                    style={{
                      opacity: (isSmallScreen && window.maximized) || isFixedSizeProgram ? 0.5 : 1,
                      cursor: (isSmallScreen && window.maximized) || isFixedSizeProgram ? 'not-allowed' : 'pointer',
                    }}
                  />
                )}
              </>
            )}
            <button
              className="xp-button"
              aria-label="Close"
              data-action="Close"
              onClick={handleClose}
              onTouchStart={(e) => handleTouchStart(e, handleClose)}
            />
          </div>
        </div>
        )}

        {!window.maximized && isResizable && !window.hideFrame && (
          <>
            <div
              className="resizer resizer-n"
              onMouseDown={(e) => handleResizeStart('n', e)}
            />
            <div
              className="resizer resizer-ne"
              onMouseDown={(e) => handleResizeStart('ne', e)}
            />
            <div
              className="resizer resizer-e"
              onMouseDown={(e) => handleResizeStart('e', e)}
            />
            <div
              className="resizer resizer-se"
              onMouseDown={(e) => handleResizeStart('se', e)}
            />
            <div
              className="resizer resizer-s"
              onMouseDown={(e) => handleResizeStart('s', e)}
            />
            <div
              className="resizer resizer-sw"
              onMouseDown={(e) => handleResizeStart('sw', e)}
            />
            <div
              className="resizer resizer-w"
              onMouseDown={(e) => handleResizeStart('w', e)}
            />
            <div
              className="resizer resizer-nw"
              onMouseDown={(e) => handleResizeStart('nw', e)}
            />
          </>
        )}

        <div 
          className="window-body" 
          style={{ 
            position: 'relative',
            ...(window.hideFrame && {
              backgroundColor: 'transparent',
            }),
            // Block pointer events on window body when an always-on-top window is open
            ...(shouldBlockPointerEvents && {
              pointerEvents: 'none',
            }),
          }}
        >
          {/* menu, toolbar, address bar currently disabled */}

          <div
            className="iframe-container"
            style={{
              position: 'relative',
              height:
                window.program === 'mycomputer' ||
                window.program === 'mydocuments'
                  ? 'calc(100% - 30px)' // Title bar only for file explorer
                  :                                   window.program === 'minesweeper' ||
                window.program === 'pinball' ||
                window.program === 'paint' ||
                window.program === 'cmd' ||
                window.program === 'imageviewer' ||
                window.program === 'pdfreader' ||
                window.program === 'contact' ||
                window.program === 'wmp' ||
                window.program === 'mediaplayer' ||
                window.program === 'about' ||
                window.program === 'messenger' ||
                window.program === 'msn' ||
                window.program === 'error-dialog' ||
                window.program === 'information-dialog'
                  ? '100%' // Fixed-size games and paint use full height
                  : `calc(100% - ${104 + (window.addressBarConfig ? 34 : 0)}px)`,
              display: 'flex',
              alignItems:
                window.program === 'mycomputer-properties' ||
                window.program === 'mycomputer' ||
                window.program === 'mydocuments' ||
                window.program === 'minesweeper' ||
                window.program === 'pinball' ||
                window.program === 'paint' ||
                window.program === 'cmd' ||
                window.program === 'imageviewer' ||
                window.program === 'pdfreader' ||
                window.program === 'contact' ||
                window.program === 'wmp' ||
                window.program === 'mediaplayer' ||
                window.program === 'about' ||
                window.program === 'messenger' ||
                window.program === 'msn' ||
                window.program === 'error-dialog' ||
                window.program === 'information-dialog'
                  ? 'stretch'
                  : 'center',
              justifyContent:
                window.program === 'mycomputer-properties' ||
                window.program === 'mycomputer' ||
                window.program === 'mydocuments' ||
                window.program === 'minesweeper' ||
                window.program === 'pinball' ||
                window.program === 'paint' ||
                window.program === 'cmd' ||
                window.program === 'imageviewer' ||
                window.program === 'pdfreader' ||
                window.program === 'contact' ||
                window.program === 'wmp' ||
                window.program === 'mediaplayer' ||
                window.program === 'about' ||
                window.program === 'messenger' ||
                window.program === 'msn'
                  ? 'stretch'
                  : 'center',
              // Block pointer events on iframe container when an always-on-top window is open
              ...(shouldBlockPointerEvents && {
                pointerEvents: 'none',
              }),
            }}
          >
            {window.program === 'mycomputer-properties' ? (
              <PropertiesWindowContent
                iconName="mycomputer"
                iconLabel="Shamlan's Computer"
                iconImage={window.icon}
                onClose={handleClose}
              />
            ) : window.program === 'mycomputer' ? (
              <FileExplorer
                key={`fileexplorer-${window.id}-mycomputer`}
                rootPath="mycomputer"
                rootName="Shamlan's Computer"
                rootIcon={window.icon}
              />
            ) : window.program === 'mydocuments' ? (
              <FileExplorer
                key={`fileexplorer-${window.id}-mydocuments`}
                rootPath="mydocuments"
                rootName="Shamlan's Documents"
                rootIcon={window.icon}
                initialPath={(window.payload as { initialPath?: string } | undefined)?.initialPath}
              />
            ) : window.program === 'notepad' ? (
              <Notepad
                windowId={window.id}
                payload={window.payload as NotepadPayload | undefined}
              />
            ) : window.program === 'imageviewer' ? (
              <ImageViewer
                windowId={window.id}
                payload={window.payload as ImageViewerPayload | undefined}
              />
            ) : window.program === 'pdfreader' ? (
              <PDFReader
                windowId={window.id}
                payload={window.payload as PDFReaderPayload | undefined}
              />
            ) : window.program === 'contact' ? (
              <Contact windowId={window.id} />
            ) : window.program === 'minesweeper' ? (
              <Minesweeper
                windowId={window.id}
                defaultDifficulty={
                  window.payload?.difficulty as
                    | 'Beginner'
                    | 'Intermediate'
                    | 'Expert'
                    | undefined
                }
              />
            ) : window.program === 'paint' ? (
              <Paint windowId={window.id} />
            ) : window.program === 'cmd' ? (
              <CMD windowId={window.id} />
            ) : window.program === 'wmp' || window.program === 'mediaplayer' ? (
              <WMP windowId={window.id} payload={window.payload} />
            ) : window.program === 'about' || window.program === 'messenger' || window.program === 'msn' ? (
              <MSN windowId={window.id} />
            ) : window.program === 'projects' ? (
              <InternetExplorer initialUrl="about:home" />
            ) : window.program === 'pinball' ? (
              <>
                <iframe
                  src="/emscripten-apps/pinball/SpaceCadetPinball.html"
                  title={window.title}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    backgroundColor: '#000',
                  }}
                />
                <div
                  className={`pinball-start-overlay ${
                    showPinballOverlay ? 'visible' : 'hidden'
                  }`}
                >
                  <div className="pinball-start-overlay-content">
                    <img
                      src="/assets/gui/LoadingIndicators-hourglass.gif"
                      alt="Loading"
                    />
                    <span>Loading</span>
                  </div>
                </div>
              </>
            ) : window.program === 'error-dialog' ? (
              <XPErrorDialog
                title={
                  (window.payload as XPErrorDialogPayload | undefined)?.title ?? window.title
                }
                message={
                  (window.payload as XPErrorDialogPayload | undefined)?.message ??
                  'This feature is not available in this demo.'
                }
                onClose={handleClose}
              />
            ) : window.program === 'information-dialog' ? (
              <XPInformationDialog
                title={
                  (window.payload as XPInformationDialogPayload | undefined)?.title ?? window.title
                }
                message={
                  (window.payload as XPInformationDialogPayload | undefined)?.message ??
                  'Information'
                }
                gameWindowId={
                  (window.payload as XPInformationDialogPayload | undefined)?.gameWindowId
                }
                gifSrc={
                  (window.payload as XPInformationDialogPayload | undefined)?.gifSrc
                }
                onClose={() => {
                  // Close the information dialog
                  handleClose()
                  // Also close the game window if specified
                  const payload = window.payload as XPInformationDialogPayload | undefined
                  if (payload?.gameWindowId) {
                    const gameWindow = windows.find((w) => w.id === payload.gameWindowId)
                    if (gameWindow) {
                      closeWindow(payload.gameWindowId)
                    }
                  }
                }}
              />
            ) : window.iframeSrc ? (
              <iframe
                src={window.iframeSrc}
                title={window.title}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  backgroundColor: '#000',
                }}
              />
            ) : (
              <>
                <div
                  style={{
                    fontSize: '18px',
                    color: '#666',
                    textAlign: 'center',
                    padding: '20px',
                  }}
                >
                  under development
                </div>
                <div
                  className="start-menu-content-click-overlay"
                  style={{ display: 'none', pointerEvents: 'none' }}
                />
              </>
            )}
          </div>
        </div>

        {/* {window.statusBarText &&
          window.program !== 'mycomputer' &&
          window.program !== 'mydocuments' &&
          window.program !== 'pinball' &&
          window.program !== 'contact' && (
            <div className="status-bar">
              <p className="status-bar-field">{window.statusBarText}</p>
            </div>
          )} */}
      </div>
    </Draggable>
  )
}
