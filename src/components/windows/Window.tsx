import { useState, useRef, useEffect } from 'react'
import { default as Draggable } from 'react-draggable'
import type { DraggableData } from 'react-draggable'
import type { WindowState } from '../../contexts/WindowContext'
import { useWindows } from '../../contexts/WindowContext'
import { PropertiesWindowContent } from './PropertiesWindowContent'
import { FileExplorer } from './FileExplorer'
import '../../styles/gui/window.css'
import '../../styles/gui/windowBars.css'

type WindowProps = {
  window: WindowState
}

export function Window({ window }: WindowProps) {
  const {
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
  // const [menuPositions, setMenuPositions] = useState<Record<string, { top: number; left: number }>>({})
  const windowRef = useRef<HTMLDivElement>(null)
  const menuRefs = useRef<Record<string, HTMLDivElement | null>>({})
  // const menuItemRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const resizeStartRef = useRef<{ x: number; y: number; width: number; height: number; left: number; top: number } | null>(null)

  const MIN_WIDTH = 480
  const MIN_HEIGHT = 540

  const activeWindow = getActiveWindow()
  const isActive = activeWindow?.id === window.id && !window.minimized

  const handleClose = () => {
    closeWindow(window.id)
  }

  const handleMinimize = () => {
    minimizeWindow(window.id)
  }

  const handleMaximize = () => {
    if (window.maximized) {
      restoreWindow(window.id)
    } else {
      maximizeWindow(window.id)
    }
  }

  const handleTitleBarClick = () => {
    if (!window.maximized) {
      focusWindow(window.id)
    }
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
    if (!window.maximized) {
      setIsDragging(true)
      focusWindow(window.id)
    }
  }

  const handleDragStop = (_e: unknown, data: DraggableData) => {
    if (!window.maximized) {
      updateWindowPosition(window.id, data.x, data.y)
    }
    setIsDragging(false)
  }

  const handleWindowClick = () => {
    focusWindow(window.id)
  }

  const handleResizeStart = (direction: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (window.maximized) return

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
        newWidth = Math.max(MIN_WIDTH, resizeStartRef.current.width + deltaX)
      }
      if (resizeDirection.includes('w')) {
        newWidth = Math.max(MIN_WIDTH, resizeStartRef.current.width - deltaX)
        newX = resizeStartRef.current.left + (resizeStartRef.current.width - newWidth)
      }
      if (resizeDirection.includes('s')) {
        newHeight = Math.max(MIN_HEIGHT, resizeStartRef.current.height + deltaY)
      }
      if (resizeDirection.includes('n')) {
        newHeight = Math.max(MIN_HEIGHT, resizeStartRef.current.height - deltaY)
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

  if (window.minimized) {
    return null
  }

  const windowStyle: React.CSSProperties = {
    width: window.maximized ? '100vw' : `${Math.max(MIN_WIDTH, window.width)}px`,
    height: window.maximized
      ? `calc(100vh - var(--taskbar-height, 30px))`
      : `${Math.max(MIN_HEIGHT, window.height)}px`,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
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
      handle=".title-bar"
    >
      <div
        ref={windowRef}
        className={`app-window ${isActive ? 'active' : ''} ${window.maximized ? 'maximized' : ''} ${isDragging ? 'dragging-window' : ''} ${isResizing ? 'resizing-window' : ''}`}
        id={window.id}
        data-program={window.program}
        style={windowStyle}
        onClick={handleWindowClick}
      >
        <div
          className="window-inactive-mask"
          style={{ display: isActive ? 'none' : 'block' }}
        />

        <div className="title-bar" onClick={handleTitleBarClick}>
          <div className="title-bar-left">
            <div className="title-bar-icon">
              <img
                decoding="async"
                loading="lazy"
                src={window.icon}
                alt={window.title}
              />
            </div>
            <div className="title-bar-text">{window.title}</div>
          </div>
          <div className="title-bar-controls">
            <button
              className="xp-button"
              aria-label="Minimize"
              data-action="minimize"
              onClick={handleMinimize}
            />
            <button
              className="xp-button"
              aria-label={window.maximized ? 'Restore' : 'Maximize'}
              data-action="maximize"
              onClick={handleMaximize}
            />
            <button
              className="xp-button"
              aria-label="Close"
              data-action="close"
              onClick={handleClose}
            />
          </div>
        </div>

        {!window.maximized && (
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

        <div className="window-body" style={{ position: 'relative' }}>
          {/* {window.menuConfig && (
            <div className="menu-bar-container">
              <div className="menu-bar">
                {window.menuConfig.items.map((item) => (
                  <div
                    key={item.menuId}
                    ref={(el) => { menuItemRefs.current[item.menuId] = el }}
                    className={`menu-item ${item.disabled ? 'disabled' : ''} ${activeMenu === item.menuId ? 'active' : ''}`}
                    data-menu={item.menuId}
                    onClick={() => !item.disabled && handleMenuClick(item.menuId)}
                  >
                    {item.label}
                  </div>
                ))}
                <img
                  className="menu-bar-logo"
                  src="./assets/gui/toolbar/barlogo.webp"
                  decoding="async"
                  loading="lazy"
                  alt="Logo"
                />
              </div>
              {window.menuConfig.items.map((item) => {
                const position = menuPositions[item.menuId] || { top: 0, left: 0 }
                return (
                  <div
                    key={item.menuId}
                    ref={(el) => { menuRefs.current[item.menuId] = el }}
                    id={`${item.menuId}-menu-${window.id}`}
                    className={`dropdown-menu ${activeMenu === item.menuId ? 'show' : ''}`}
                    style={{
                      position: 'absolute',
                      top: `${position.top}px`,
                      left: `${position.left}px`,
                      zIndex: 99999,
                    }}
                  >
                  {item.options?.map((option, idx) =>
                    option.separator ? (
                      <div key={idx} className="menu-separator" />
                    ) : (
                      <div
                        key={idx}
                        className={`menu-option ${option.disabled ? 'disabled' : ''}`}
                        data-action={option.action}
                        onClick={() => !option.disabled && handleMenuOptionClick(option.action)}
                      >
                        {option.label}
                      </div>
                    )
                  )}
                  </div>
                )
              })}
            </div>
          )} */}

          {/* {window.toolbarConfig && (
            <div className="toolbar-container">
              <div className="toolbar-row">
                {window.toolbarConfig.buttons.map((button, idx) => (
                  <div key={button.id || idx} style={{ display: 'flex', alignItems: 'center' }}>
                    <div
                      className={`toolbar-button ${button.disabled ? 'disabled' : ''}`}
                      data-action={button.action}
                      onClick={() => !button.disabled && handleMenuOptionClick(button.action)}
                    >
                      <img
                        decoding="async"
                        loading="lazy"
                        alt={button.label}
                        width="25"
                        height="25"
                        src={button.icon}
                      />
                      <span>{button.label}</span>
                    </div>
                    {idx < window.toolbarConfig!.buttons.length - 1 && (
                      <div className="vertical_line" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )} */}

          {/* {window.addressBarConfig && (
            <div className="addressbar-container">
              <div className="addressbar-row">
                <div className="address-label-container">
                  <span style={{ color: '#7f7c73', fontSize: '11px' }}>Address</span>
                </div>
                <div className="addressbar">
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <img
                      decoding="async"
                      loading="lazy"
                      style={{ margin: '0 3px 0 0' }}
                      alt="icon"
                      width="14"
                      height="14"
                      src={window.addressBarConfig.icon}
                    />
                    <span className="addressbar-title">
                      {window.addressBarConfig.address || window.addressBarConfig.title}
                    </span>
                  </div>
                  <img
                    decoding="async"
                    loading="lazy"
                    alt="dropdown"
                    className="dropdownIcon"
                    width="16"
                    height="18"
                    src="./assets/gui/toolbar/tooldropdown.webp"
                    style={{ filter: 'grayscale(100%)', opacity: 0.6 }}
                  />
                  <div
                    className="address-bar-progress complete"
                    aria-hidden="true"
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="go-button-container">
                  <img
                    decoding="async"
                    loading="lazy"
                    alt="go"
                    className="goIcon"
                    width="20"
                    height="20"
                    src="./assets/gui/toolbar/go.webp"
                    style={{ filter: 'grayscale(100%)', opacity: 0.6 }}
                  />
                  <span>Go</span>
                </div>
              </div>
            </div>
          )} */}

          <div
            className="iframe-container"
            style={{
              position: 'relative',
              height: window.program === 'mycomputer' || window.program === 'mydocuments' 
                ? 'calc(100% - 30px)' // Title bar only for file explorer
                : `calc(100% - ${104 + (window.addressBarConfig ? 34 : 0)}px)`,
              display: 'flex',
              alignItems: window.program === 'mycomputer-properties' || window.program === 'mycomputer' || window.program === 'mydocuments' ? 'stretch' : 'center',
              justifyContent: window.program === 'mycomputer-properties' || window.program === 'mycomputer' || window.program === 'mydocuments' ? 'stretch' : 'center',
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
                rootPath="mycomputer"
                rootName="Shamlan's Computer"
                rootIcon={window.icon}
              />
            ) : window.program === 'mydocuments' ? (
              <FileExplorer
                rootPath="mydocuments"
                rootName="Shamlan's Documents"
                rootIcon={window.icon}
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

        {window.statusBarText && window.program !== 'mycomputer' && window.program !== 'mydocuments' && (
          <div className="status-bar">
            <p className="status-bar-field">{window.statusBarText}</p>
          </div>
        )}
      </div>
    </Draggable>
  )
}

