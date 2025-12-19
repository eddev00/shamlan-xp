/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import type { ReactNode } from 'react';

export type WindowState = {
  id: string
  program: string
  title: string
  icon: string
  width: number
  height: number
  x: number
  y: number
  minimized: boolean
  maximized: boolean
  zIndex: number
  iframeSrc?: string
  menuConfig?: MenuConfig
  toolbarConfig?: ToolbarConfig
  addressBarConfig?: AddressBarConfig
  statusBarText?: string
  payload?: Record<string, unknown>
  hideFrame?: boolean
}

export type MenuConfig = {
  items: MenuItem[]
}

export type MenuItem = {
  label: string
  menuId: string
  disabled?: boolean
  options?: MenuOption[]
}

export type MenuOption = {
  label: string
  action?: string
  disabled?: boolean
  separator?: boolean
}

export type ToolbarConfig = {
  buttons: ToolbarButton[]
}

export type ToolbarButton = {
  id: string
  label: string
  icon: string
  action?: string
  disabled?: boolean
}

export type AddressBarConfig = {
  icon: string
  title: string
  address?: string
}

type WindowContextType = {
  windows: WindowState[]
  openWindow: (config: Omit<WindowState, 'id' | 'zIndex'>) => string
  closeWindow: (id: string) => void
  minimizeWindow: (id: string) => void
  maximizeWindow: (id: string) => void
  restoreWindow: (id: string) => void
  focusWindow: (id: string) => void
  blurAllWindows: () => void
  updateWindowPosition: (id: string, x: number, y: number) => void
  updateWindowSize: (id: string, width: number, height: number) => void
  updateWindowProperty: <K extends keyof WindowState>(id: string, property: K, value: WindowState[K]) => void
  getActiveWindow: () => WindowState | undefined
}

const WindowContext = createContext<WindowContextType | undefined>(undefined)

let nextZIndex = 100
let windowIdCounter = 0

export function WindowProvider({ children }: { children: ReactNode }) {
  const [windows, setWindows] = useState<WindowState[]>([])
  const [focusedWindowId, setFocusedWindowId] = useState<string | null>(null)
  const [openingCount, setOpeningCount] = useState(0)

  const openWindow = useCallback((config: Omit<WindowState, 'id' | 'zIndex'>) => {
    // Check if screen width is less than 450px - force maximized on small screens
    // Use both innerWidth and screen.width for better mobile detection
    const screenWidth = globalThis.window.innerWidth || globalThis.window.screen?.width || 0
    const isSmallScreen = screenWidth < 450
    
    const id = `${config.program}-window-${++windowIdCounter}`
    
    // Indicate that a window is opening (for wait cursor)
    setOpeningCount((prev) => prev + 1)

    // Play navigation sound immediately
    const audio = new Audio('/assets/sounds/navigation-start.mp3')
    audio.play().catch((error) => {
      console.error('Failed to play navigation sound:', error)
    })

    // Special-case the XP-style error dialog so the outer
    // app window exactly matches the inner xp.css window size.
    if (config.program === 'error-dialog') {
      window.setTimeout(() => {
        const finalZIndex = nextZIndex++
        const newWindow: WindowState = {
          ...config,
          id,
          zIndex: finalZIndex,
          // Use the exact size requested by the caller
          width: config.width,
          height: config.height,
          // Never auto-maximize small error dialogs on mobile
          maximized: false,
        }

        setFocusedWindowId(id)
        setWindows((prev) => [...prev, newWindow])
        setOpeningCount((prev) => Math.max(0, prev - 1))
      }, 700)

      return id
    }

    // Define minimum dimensions based on program type
    const MIN_WIDTH = 480
    const MIN_HEIGHT = 540
    const effectiveMinWidth =
      config.program === 'about' || config.program === 'messenger' || config.program === 'msn'
        ? 640
        : MIN_WIDTH
    const effectiveMinHeight =
      config.program === 'about' ||
      config.program === 'messenger' ||
      config.program === 'msn'
        ? 500 // Match Media Player height
        : config.program === 'mycomputer-properties'
        ? 640 // 100px taller than default MIN_HEIGHT
        : config.program === 'pinball'
        ? 458
        : MIN_HEIGHT
    
    // Calculate responsive min dimensions
    const taskbarHeight = 30
    const screenHeight = globalThis.window.innerHeight || 1080
    const maxAvailableWidth = screenWidth
    const maxAvailableHeight = screenHeight - taskbarHeight
    const responsiveMinWidth = Math.min(effectiveMinWidth, maxAvailableWidth)
    const responsiveMinHeight = Math.min(effectiveMinHeight, maxAvailableHeight)
    
    // Enforce minimum dimensions before creating window
    const validatedWidth = Math.max(config.width, responsiveMinWidth)
    const validatedHeight = Math.max(config.height, responsiveMinHeight)

    // Delay actual window creation to simulate loading
    window.setTimeout(() => {
      // Calculate zIndex at the time of adding to ensure it's the highest
      // This ensures new windows always appear on top of existing windows
      const finalZIndex = nextZIndex++
      const newWindow: WindowState = {
        ...config,
        width: validatedWidth,
        height: validatedHeight,
        id,
        zIndex: finalZIndex,
        // ALWAYS override maximized state on small screens - ignore what was passed
        maximized: isSmallScreen,
      }
      
      // Set focus first, then add window - this ensures it appears on top
      setFocusedWindowId(id)
      setWindows((prev) => [...prev, newWindow])
      setOpeningCount((prev) => Math.max(0, prev - 1))
    }, 700)

    return id
  }, [])

  const closeWindow = useCallback((id: string) => {
    setWindows((prev) => prev.filter((w) => w.id !== id))
  }, [])

  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, minimized: true } : w))
    )
  }, [])

  const maximizeWindow = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, maximized: true, minimized: false } : w))
    )
  }, [])

  const restoreWindow = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, maximized: false, minimized: false } : w))
    )
  }, [])

  const focusWindow = useCallback((id: string) => {
    setFocusedWindowId(id)
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, zIndex: nextZIndex++ } : w))
    )
  }, [])

  const blurAllWindows = useCallback(() => {
    setFocusedWindowId(null)
  }, [])

  const updateWindowPosition = useCallback((id: string, x: number, y: number) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, x, y } : w))
    )
  }, [])

  const updateWindowSize = useCallback((id: string, width: number, height: number) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, width, height } : w))
    )
  }, [])

  const updateWindowProperty = useCallback(<K extends keyof WindowState>(id: string, property: K, value: WindowState[K]) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, [property]: value } : w))
    )
  }, [])

  const getActiveWindow = useCallback(() => {
    if (focusedWindowId === null) {
      return undefined
    }
    const sorted = [...windows].sort((a, b) => b.zIndex - a.zIndex)
    const active = sorted.find((w) => !w.minimized && w.id === focusedWindowId)
    return active
  }, [windows, focusedWindowId])

  // Toggle global wait cursor while any windows are "opening"
  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement

    if (openingCount > 0) {
      root.classList.add('xp-wait-cursor')
    } else {
      root.classList.remove('xp-wait-cursor')
    }

    // Cleanup to avoid leaving the cursor stuck in "wait"
    return () => {
      root.classList.remove('xp-wait-cursor')
    }
  }, [openingCount])

  return (
    <WindowContext.Provider
      value={{
        windows,
        openWindow,
        closeWindow,
        minimizeWindow,
        maximizeWindow,
        restoreWindow,
        focusWindow,
        blurAllWindows,
        updateWindowPosition,
        updateWindowSize,
        updateWindowProperty,
        getActiveWindow,
      }}
    >
      {children}
    </WindowContext.Provider>
  )
}

export function useWindows() {
  const context = useContext(WindowContext)
  if (!context) {
    throw new Error('useWindows must be used within WindowProvider')
  }
  return context
}

