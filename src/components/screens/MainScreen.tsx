
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, MouseEvent as ReactMouseEvent, RefObject } from 'react'
import { default as Draggable } from 'react-draggable'
import type { DraggableData } from 'react-draggable'
import { useWindows } from '../../contexts/WindowContext'
import { WindowsContainer } from '../windows/WindowsContainer'
import { DesktopContextMenu, type DesktopContextMenuState, type ContextMenuItem } from '../desktop/DesktopContextMenu'
import '../../styles/gui/taskbar.css'
import '../../styles/gui/startMenu.css'
import '../../styles/gui/desktop.css'
import '../../styles/themes/_window.scss'
import '../../styles/main.css'
import '../../styles/utils/contextMenu.css'

 


const desktopIconsData = [
  {
    name: 'mycomputer',
    label: "Shamlan's Computer",
    alt: 'My Computer',
    image: './assets/gui/desktop/mycomputer.png',
  },
  {
    name: 'mydocuments',
    label: "Shamlan's Documents",
    alt: 'My Documents',
    image: './assets/gui/desktop/My Documents.png',
  },
  {
    name: 'projects',
    label: 'Shamlan\'s Socials',
    alt: 'My Projects',
    image: './assets/gui/desktop/projects.webp',
  },
  {
    name: 'contact',
    label: 'E-mail Shamlan',
    alt: 'Contact Me',
    image: './assets/gui/desktop/contact.webp',
  },
  {
    name: 'about',
    label: 'Shamlan\'s Messenger',
    alt: 'About Me',
    image: './assets/gui/desktop/MSN Messenger.png',
  },
  {
    name: 'minesweeper',
    label: 'Minesweeper',
    alt: 'Minesweeper',
    image: './assets/gui/minesweaper/Minesweeper.png',
  },
  {
    name: 'pinball',
    label: 'Pinball',
    alt: '3D Pinball for Windows - Space Cadet',
    image: './assets/gui/space-cadet/desktop-icon.png',
  },
] as const

const DESKTOP_CONTEXT_MENU_ITEMS: ContextMenuItem[] = [
  { id: 'desktop-refresh', label: 'Refresh' },
  { id: 'desktop-arrange-separator', separator: true },
  { id: 'desktop-arrange', label: 'Arrange Icons', disabled: true },
  { id: 'desktop-new-separator', separator: true },
  { id: 'desktop-new', label: 'New', disabled: true },
  { id: 'desktop-properties-separator', separator: true },
  { id: 'desktop-properties', label: 'Properties', disabled: true },
]

const ICON_CONTEXT_MENU_ITEMS: ContextMenuItem[] = [
  { id: 'icon-open', label: 'Open' },
  { id: 'icon-open-new', label: 'Open in New Window', disabled: true },
  { id: 'icon-separator-launch', separator: true },
  { id: 'icon-create-shortcut', label: 'Create Shortcut', disabled: true },
  { id: 'icon-delete', label: 'Delete', shortcut: 'Del', disabled: true },
  { id: 'icon-rename', label: 'Rename', shortcut: 'F2', disabled: true },
  { id: 'icon-separator-details', separator: true },
  { id: 'icon-properties', label: 'Properties' },
]

type IconPosition = {
  x: number
  y: number
}

// Grid configuration - matches CSS variables
const GRID_CELL_SIZE = 110 // --desktop-icon-cell-size
const GRID_GAP = 6 // grid-gap from CSS
const GRID_STEP = GRID_CELL_SIZE + GRID_GAP
const DESKTOP_PADDING_X = 2 // from CSS padding
const DESKTOP_PADDING_Y = 2 // from CSS padding

// Calculate grid position from pixel coordinates
const snapToGrid = (x: number, y: number): IconPosition => {
  const gridX = Math.round((x - DESKTOP_PADDING_X) / GRID_STEP)
  const gridY = Math.round((y - DESKTOP_PADDING_Y) / GRID_STEP)
  return {
    x: Math.max(0, gridX * GRID_STEP + DESKTOP_PADDING_X),
    y: Math.max(0, gridY * GRID_STEP + DESKTOP_PADDING_Y),
  }
}

// Get default position for an icon based on its index
const getDefaultPosition = (index: number): IconPosition => {
  const gridX = index % 2
  const gridY = Math.floor(index / 2)
  return {
    x: gridX * GRID_STEP + DESKTOP_PADDING_X,
    y: gridY * GRID_STEP + DESKTOP_PADDING_Y,
  }
}

// Load positions from localStorage
const loadIconPositions = (): Record<string, IconPosition> => {
  try {
    const saved = localStorage.getItem('desktopIconPositions')
    if (saved) {
      return JSON.parse(saved)
    }
  } catch (error) {
    console.error('Failed to load icon positions:', error)
  }
  return {}
}

// Save positions to localStorage
const saveIconPositions = (positions: Record<string, IconPosition>) => {
  try {
    localStorage.setItem('desktopIconPositions', JSON.stringify(positions))
  } catch (error) {
    console.error('Failed to save icon positions:', error)
  }
}

// Check if a position is occupied by another icon
const isPositionOccupied = (
  position: IconPosition,
  iconName: string,
  allPositions: Record<string, IconPosition>
): boolean => {
  return Object.entries(allPositions).some(
    ([name, pos]) => name !== iconName && pos.x === position.x && pos.y === position.y
  )
}

function MainScreen() {
  const { windows, openWindow, focusWindow, restoreWindow, minimizeWindow, blurAllWindows, getActiveWindow } = useWindows()
  const [isStartMenuOpen, setIsStartMenuOpen] = useState(false)
  const [isRecentlyUsedOpen, setIsRecentlyUsedOpen] = useState(false)
  const [isAllProgramsOpen, setIsAllProgramsOpen] = useState(false)
  const [isGamesOpen, setIsGamesOpen] = useState(false)
  const [selectedDesktopIcon, setSelectedDesktopIcon] = useState<string | null>(
    null
  )
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isFullscreenTooltipVisible, setIsFullscreenTooltipVisible] = useState(false)
  const [fullscreenTooltipPosition, setFullscreenTooltipPosition] = useState({ top: 0, left: 0 })
  const [recentlyUsedMenuPosition, setRecentlyUsedMenuPosition] = useState({
    left: 0,
    top: 0,
  })
  const [allProgramsMenuPosition, setAllProgramsMenuPosition] = useState({
    left: 0,
    top: 0,
  })
  const [gamesMenuPosition, setGamesMenuPosition] = useState({
    left: 0,
    top: 0,
  })
  
  // Initialize icon positions from localStorage or defaults
  const [iconPositions, setIconPositions] = useState<Record<string, IconPosition>>(() => {
    const saved = loadIconPositions()
    const positions: Record<string, IconPosition> = {}

    desktopIconsData.forEach((icon, index) => {
      // If we have a saved position, always use it
      const savedPos = saved[icon.name]
      if (savedPos) {
        positions[icon.name] = savedPos
        return
      }

      // Otherwise, find the first free grid cell starting from the default one
      let slotIndex = index
      let candidate = getDefaultPosition(slotIndex)
      while (isPositionOccupied(candidate, icon.name, positions)) {
        slotIndex += 1
        candidate = getDefaultPosition(slotIndex)
      }
      positions[icon.name] = candidate
    })

    return positions
  })
  
  const [draggingIcon, setDraggingIcon] = useState<string | null>(null)
  const [originalDragPosition, setOriginalDragPosition] = useState<IconPosition | null>(null)
  const [contextMenu, setContextMenu] = useState<DesktopContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    type: 'desktop',
    targetIcon: null,
  })
  const [isDesktopRefreshing, setIsDesktopRefreshing] = useState(false)
  const desktopRefreshTimer = useRef<number | null>(null)
  
  const recentlyUsedTriggerRef = useRef<HTMLLIElement | null>(null)
  const allProgramsTriggerRef = useRef<HTMLDivElement | null>(null)
  const recentlyUsedMenuRef = useRef<HTMLDivElement | null>(null)
  const allProgramsMenuRef = useRef<HTMLDivElement | null>(null)
  const gamesTriggerRef = useRef<HTMLLIElement | null>(null)
  const gamesMenuRef = useRef<HTMLDivElement | null>(null)
  const startMenuRef = useRef<HTMLDivElement | null>(null)
  const startButtonRef = useRef<HTMLButtonElement | null>(null)
  const desktopIconsRef = useRef<HTMLDivElement | null>(null)
  const mainScreenRef = useRef<HTMLElement | null>(null)
  const fullscreenIconRef = useRef<HTMLImageElement | null>(null)
  const desktopIconStyle: CSSProperties = { '--icon-scale': 1 } as CSSProperties
  
  // Create refs for each icon using useMemo to avoid accessing refs during render
  const iconRefs = useMemo(() => {
    const refs: Record<string, RefObject<HTMLDivElement>> = {}
    desktopIconsData.forEach((icon) => {
      // Create a proper ref object - RefObject allows current to be null
      const refObj = { current: null as HTMLDivElement | null } as RefObject<HTMLDivElement>
      refs[icon.name] = refObj
    })
    return refs
  }, [])

  const closeContextMenu = () => {
    setContextMenu((prev) =>
      prev.visible ? { ...prev, visible: false, targetIcon: null } : prev
    )
  }

  const openContextMenu = (
    event: ReactMouseEvent<HTMLElement>,
    type: DesktopContextMenuState['type'],
    targetIcon?: string
  ) => {
    event.preventDefault()
    event.stopPropagation()
    const approxDimensions = {
      width: 190,
      height: type === 'icon' ? 190 : 160,
    }
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const nextX = Math.min(event.clientX, viewportWidth - approxDimensions.width)
    const nextY = Math.min(event.clientY, viewportHeight - approxDimensions.height)
    setContextMenu({
      visible: true,
      x: Math.max(0, nextX),
      y: Math.max(0, nextY),
      type,
      targetIcon: targetIcon ?? null,
    })
  }

  const playNavigationSound = () => {
    const audio = new Audio("/assets/sounds/navigation-start.mp3")
    audio.play().catch((error) => {
      console.error("Failed to play navigation sound:", error)
    })
  }

  const toggleStartMenu = () => {
    setIsStartMenuOpen((prev) => {
      const next = !prev
      if (next) {
        // Play sound when opening start menu
        playNavigationSound()
      }
      if (!next) {
        setIsRecentlyUsedOpen(false)
        setIsAllProgramsOpen(false)
      }
      return next
    })
  }

  const updateRecentlyUsedMenuPosition = () => {
    const trigger = recentlyUsedTriggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const menuHeight = recentlyUsedMenuRef.current?.offsetHeight ?? 0
    setRecentlyUsedMenuPosition({
      left: rect.right + window.scrollX,
      top: rect.bottom + window.scrollY - menuHeight,
    })
  }

  const updateAllProgramsMenuPosition = () => {
    const trigger = allProgramsTriggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const menuHeight = allProgramsMenuRef.current?.offsetHeight ?? 0
    setAllProgramsMenuPosition({
      left: rect.right + window.scrollX,
      top: rect.bottom + window.scrollY - menuHeight,
    })
  }

  const updateGamesMenuPosition = () => {
    const trigger = gamesTriggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const menuHeight = gamesMenuRef.current?.offsetHeight ?? 0
    setGamesMenuPosition({
      left: rect.right + window.scrollX,
      top: rect.bottom + window.scrollY - menuHeight,
    })
  }

  const handleRecentlyUsedEnter = () => {
    setIsRecentlyUsedOpen(true)
  }

  const handleRecentlyUsedLeave = () => {
    setIsRecentlyUsedOpen(false)
  }

  const handleAllProgramsEnter = () => {
    setIsAllProgramsOpen(true)
  }

  const handleAllProgramsLeave = (event?: ReactMouseEvent<HTMLElement>) => {
    // When moving from All Programs into the Games submenu, keep both open
    if (event) {
      const nextTarget = event.relatedTarget as HTMLElement | null
      if (nextTarget && nextTarget.closest('.games-menu')) {
        return
      }
    }
    setIsAllProgramsOpen(false)
    setIsGamesOpen(false)
  }

  const handleGamesEnter = () => {
    setIsGamesOpen(true)
  }

  const handleGamesLeave = () => {
    setIsGamesOpen(false)
  }

  const handleDesktopIconActivate = (iconName: string) => {
    // Only select if not dragging
    if (!draggingIcon || draggingIcon !== iconName) {
      setSelectedDesktopIcon(iconName)
    }
  }

  const handleOpenProgram = (programName: string) => {
    // Close start menu and any submenus when launching a program
    setIsStartMenuOpen(false)
    setIsRecentlyUsedOpen(false)
    setIsAllProgramsOpen(false)
    setIsGamesOpen(false)

    const existingWindow = windows.find((w) => w.program === programName)
    if (existingWindow) {
      if (existingWindow.minimized) {
        restoreWindow(existingWindow.id)
      }
      focusWindow(existingWindow.id)
      return
    }

    const icon = desktopIconsData.find((i) => i.name === programName)
    if (!icon) return

    let windowConfig: Parameters<typeof openWindow>[0] = {
      program: programName,
      title: icon.label,
      icon: icon.image,
      width: 800,
      height: 600,
      x: 100 + windows.length * 30,
      y: 50 + windows.length * 30,
      minimized: false,
      maximized: false,
    }

    if (programName === 'minesweeper') {
      // Calculate initial size for Beginner difficulty
      const cellSize = 16;
      const padding = 10;
      const topBarHeight = 20;
      const scoreBarHeight = 34;
      const scoreBarPadding = 5;
      const borderWidth = 6;
      const config = { rows: 9, columns: 9 }; // Beginner
      
      windowConfig = {
        ...windowConfig,
        width: config.columns * cellSize + borderWidth + padding,
        height: topBarHeight + scoreBarHeight + scoreBarPadding + config.rows * cellSize + borderWidth + padding,
        payload: { difficulty: 'Beginner' },
      };
    } else if (programName === 'pinball') {
      // Space Cadet Pinball (Emscripten build embedded via iframe)
      windowConfig = {
        ...windowConfig,
        // Outer window sized so inner content area is ~600x428
        width: 600,
        height: 458,
        iframeSrc: '/emscripten-apps/pinball/SpaceCadetPinball.html',
        statusBarText: '3D Pinball for Windows - Space Cadet',
      }
    }

    if (programName === 'projects') {
      windowConfig = {
        ...windowConfig,
        width: 860,
        height: 614,
        menuConfig: {
          items: [
            {
              label: 'File',
              menuId: 'file',
              options: [
                { label: 'New Window', disabled: true },
                { label: 'Save As...', disabled: true },
                { label: '', separator: true },
                { label: 'Page Setup...', disabled: true },
                { label: 'Print...', disabled: true },
                { label: '', separator: true },
                { label: 'Exit', action: 'exitProgram' },
              ],
            },
            {
              label: 'View',
              menuId: 'view',
              options: [
                { label: 'Maximize', action: 'maximizeWindow' },
                { label: 'Minimize', action: 'minimizeWindow' },
              ],
            },
            {
              label: 'Tools',
              menuId: 'tools',
              disabled: true,
            },
            {
              label: 'Help',
              menuId: 'help',
              disabled: true,
            },
          ],
        },
        toolbarConfig: {
          buttons: [
            { id: 'home', label: 'Home', icon: './assets/gui/toolbar/home.webp', disabled: true },
            { id: 'previous', label: 'Back', icon: './assets/gui/toolbar/back.webp', disabled: true },
            { id: 'next', label: 'Forward', icon: './assets/gui/toolbar/forward.webp', disabled: true },
            { id: 'favorites', label: 'Favorites', icon: './assets/gui/toolbar/favorites.webp', disabled: true },
            { id: 'theme', label: 'Light/Dark', icon: './assets/gui/toolbar/views.webp', action: 'theme:toggle' },
          ],
        },
        addressBarConfig: {
          icon: icon.image,
          title: 'https://www.myprojects.com',
          address: 'https://www.myprojects.com',
        },
        iframeSrc: 'src/apps/Youtube/index.html',
        statusBarText: 'Select a project to view details',
      }
    } else if (programName === 'resume') {
      windowConfig = {
        ...windowConfig,
        width: 706,
        height: 748,
        menuConfig: {
          items: [
            {
              label: 'File',
              menuId: 'file',
              options: [
                { label: 'Save', action: 'saveResume' },
                { label: 'Print', disabled: true },
                { label: '', separator: true },
                { label: 'Exit', action: 'exitProgram' },
              ],
            },
            {
              label: 'View',
              menuId: 'view',
              options: [
                { label: 'Maximize', action: 'maximizeWindow' },
                { label: 'Minimize', action: 'minimizeWindow' },
              ],
            },
            {
              label: 'Help',
              menuId: 'help',
              disabled: true,
            },
          ],
        },
        toolbarConfig: {
          buttons: [
            { id: 'zoom', label: 'Zoom', icon: './assets/gui/toolbar/search.webp', action: 'toggleZoom' },
            { id: 'save', label: 'Save', icon: './assets/gui/toolbar/save.webp', action: 'saveResume' },
            { id: 'print', label: 'Print', icon: './assets/gui/toolbar/print.webp', disabled: true },
            { id: 'email', label: 'Contact Me', icon: './assets/gui/desktop/contact.webp', action: 'openContact' },
          ],
        },
        iframeSrc: 'src/apps/resume/resume.html',
        statusBarText: 'Click to zoom, then drag to view other areas',
      }
    }

    openWindow(windowConfig)
  }

  const handleOpenProperties = (iconName: string) => {
    // Only allow properties for mycomputer icon
    if (iconName !== 'mycomputer') return

    const existingWindow = windows.find((w) => w.program === 'mycomputer-properties')
    if (existingWindow) {
      if (existingWindow.minimized) {
        restoreWindow(existingWindow.id)
      }
      focusWindow(existingWindow.id)
      return
    }

    const icon = desktopIconsData.find((i) => i.name === iconName)
    if (!icon) return

    const windowConfig: Parameters<typeof openWindow>[0] = {
      program: 'mycomputer-properties',
      title: 'System Properties',
      icon: icon.image,
      width: 500,
      height: 450,
      x: 100 + windows.length * 30,
      y: 50 + windows.length * 30,
      minimized: false,
      maximized: false,
    }

    openWindow(windowConfig)
  }

  const handleTaskbarItemClick = (windowId: string) => {
    const window = windows.find((w) => w.id === windowId)
    if (!window) return

    if (window.minimized) {
      restoreWindow(windowId)
      focusWindow(windowId)
    } else {
      const activeWindow = getActiveWindow()
      // If this window is the active window, minimize it
      // Otherwise, just focus it
      if (activeWindow?.id === windowId) {
        minimizeWindow(windowId)
      } else {
        focusWindow(windowId)
      }
    }
  }

  const handleDesktopButtonClick = () => {
    // Minimize all open windows (show desktop)
    windows.forEach((window) => {
      if (!window.minimized) {
        minimizeWindow(window.id)
      }
    })
    // Also blur all windows and close start menu
    blurAllWindows()
    setIsStartMenuOpen(false)
    setIsRecentlyUsedOpen(false)
    setIsAllProgramsOpen(false)
  }

  const handleDesktopIconKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    iconName: string
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      handleDesktopIconActivate(iconName)
    }
  }

  const handleIconDragStart = (iconName: string) => {
    setDraggingIcon(iconName)
    setSelectedDesktopIcon(iconName)
    // Store the original position before dragging
    setOriginalDragPosition(iconPositions[iconName] || null)
  }

  const handleIconDragStop = (iconName: string, data: DraggableData) => {
    const snapped = snapToGrid(data.x, data.y)
    setIconPositions((prev) => {
      // If the target position is occupied, return to original position
      const finalPosition = isPositionOccupied(snapped, iconName, prev) && originalDragPosition
        ? originalDragPosition
        : snapped
      
      const newPositions = { ...prev, [iconName]: finalPosition }
      saveIconPositions(newPositions)
      return newPositions
    })
    setDraggingIcon(null)
    setOriginalDragPosition(null)
  }

  const refreshDesktopIcons = () => {
    if (isDesktopRefreshing) return
    setIsDesktopRefreshing(true)
    setIconPositions((prev) => ({ ...prev }))
    if (desktopRefreshTimer.current) {
      window.clearTimeout(desktopRefreshTimer.current)
    }
    desktopRefreshTimer.current = window.setTimeout(() => {
      setIsDesktopRefreshing(false)
      desktopRefreshTimer.current = null
    }, 50)
  }

  useEffect(() => {
    if (!contextMenu.visible) return

    const handleClickOutsideMenu = (event: Event) => {
      const target = event.target
      if (target instanceof HTMLElement && target.closest('.desktop-context-menu')) {
        return
      }
      closeContextMenu()
    }

    const handleEscapeKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeContextMenu()
      }
    }

    window.addEventListener('mousedown', handleClickOutsideMenu)
    window.addEventListener('scroll', handleClickOutsideMenu, { passive: true })
    window.addEventListener('keydown', handleEscapeKey)

    return () => {
      window.removeEventListener('mousedown', handleClickOutsideMenu)
      window.removeEventListener('scroll', handleClickOutsideMenu)
      window.removeEventListener('keydown', handleEscapeKey)
    }
  }, [contextMenu.visible])

  useEffect(() => {
    return () => {
      if (desktopRefreshTimer.current) {
        window.clearTimeout(desktopRefreshTimer.current)
      }
    }
  }, [])

  useEffect(() => {
    if (isRecentlyUsedOpen) {
      updateRecentlyUsedMenuPosition()
    }
  }, [isRecentlyUsedOpen])

  useEffect(() => {
    if (isAllProgramsOpen) {
      updateAllProgramsMenuPosition()
    }
  }, [isAllProgramsOpen])

  useEffect(() => {
    if (isGamesOpen) {
      updateGamesMenuPosition()
    }
  }, [isGamesOpen])

  // Close start menu when clicking outside
  useEffect(() => {
    if (!isStartMenuOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      const targetEl = target as HTMLElement | null

      const clickedInsideStartMenu =
        (startMenuRef.current && startMenuRef.current.contains(target)) ||
        (startButtonRef.current && startButtonRef.current.contains(target)) ||
        targetEl?.closest('.all-programs-menu') ||
        targetEl?.closest('.recently-used-menu') ||
        targetEl?.closest('.games-menu')

      if (!clickedInsideStartMenu) {
        setIsStartMenuOpen(false)
        setIsRecentlyUsedOpen(false)
        setIsAllProgramsOpen(false)
        setIsGamesOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isStartMenuOpen])

  // Deselect desktop icon and blur windows when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      
      // Check if clicking on a window
      const isWindow = (target as HTMLElement).closest?.('.app-window, #windows-container')
      
      // Deselect icon if clicking anywhere except on desktop icons
      if (
        selectedDesktopIcon &&
        desktopIconsRef.current &&
        !desktopIconsRef.current.contains(target)
      ) {
        setSelectedDesktopIcon(null)
      }
      
      // Blur windows if clicking outside windows (but not on taskbar/start menu)
      if (!isWindow) {
        const isTaskbar = (target as HTMLElement).closest?.('.taskbar, .startmenu')
        if (!isTaskbar) {
          blurAllWindows()
        }
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [selectedDesktopIcon, blurAllWindows])

  // Handle clicks on desktop background to deselect icons and blur windows
  const handleDesktopBackgroundClick = (event: React.MouseEvent) => {
    // Only deselect if clicking directly on the background, not on child elements
    if (event.target === event.currentTarget) {
      setSelectedDesktopIcon(null)
      blurAllWindows()
    }
  }

  // Toggle fullscreen mode
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      // Enter fullscreen
      document.documentElement.requestFullscreen().catch((err) => {
        console.error('Error attempting to enable fullscreen:', err)
      })
    } else {
      // Exit fullscreen
      document.exitFullscreen().catch((err) => {
        console.error('Error attempting to exit fullscreen:', err)
      })
    }
  }

  // Handle fullscreen icon hover to show tooltip
  const handleFullscreenIconMouseEnter = () => {
    if (fullscreenIconRef.current) {
      const rect = fullscreenIconRef.current.getBoundingClientRect()
      // Position tooltip on top of the icon, centered horizontally
      setFullscreenTooltipPosition({
        top: rect.top - 20, // Position above the icon
        left: rect.left + rect.width / 2, // Center horizontally
      })
      setIsFullscreenTooltipVisible(true)
    }
  }

  const handleFullscreenIconMouseLeave = () => {
    setIsFullscreenTooltipVisible(false)
  }

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null
        mozFullScreenElement?: Element | null
        msFullscreenElement?: Element | null
      }
      const isFullscreenActive = !!(
        document.fullscreenElement ||
        doc.webkitFullscreenElement ||
        doc.mozFullScreenElement ||
        doc.msFullscreenElement
      )
      setIsFullscreen(isFullscreenActive)
    }

    // Check initial state
    handleFullscreenChange()

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange)
    document.addEventListener('mozfullscreenchange', handleFullscreenChange)
    document.addEventListener('MSFullscreenChange', handleFullscreenChange)

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange)
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange)
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange)
    }
  }, [])

  // Handle clicks on desktop icons container (empty space between icons)
  const handleDesktopIconsContainerClick = (event: React.MouseEvent) => {
    // Check if we clicked directly on the container (empty space) and not on an icon
    const target = event.target as HTMLElement
    // If clicking on the container itself (empty space), deselect and blur windows
    if (target === event.currentTarget) {
      setSelectedDesktopIcon(null)
      blurAllWindows()
      return
    }
    // If clicking on something that's not an icon or icon content, deselect and blur windows
    const isIcon = target.closest('.desktop-icon')
    if (!isIcon) {
      setSelectedDesktopIcon(null)
      blurAllWindows()
    }
  }

  const handleDesktopIconsContainerContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement
    const isIcon = target.closest('.desktop-icon')
    if (!isIcon) {
      openContextMenu(event, 'desktop')
    }
  }

  const handleDesktopIconContextMenu = (
    event: ReactMouseEvent<HTMLDivElement>,
    iconName: string
  ) => {
    handleDesktopIconActivate(iconName)
    openContextMenu(event, 'icon', iconName)
  }

  const handleContextMenuSelect = (itemId: string, menuState: DesktopContextMenuState) => {
    if (menuState.type === 'icon' && menuState.targetIcon) {
      if (itemId === 'icon-open') {
        handleOpenProgram(menuState.targetIcon)
      } else if (itemId === 'icon-properties') {
        handleOpenProperties(menuState.targetIcon)
      }
    } else if (menuState.type === 'desktop') {
      if (itemId === 'desktop-refresh') {
        refreshDesktopIcons()
      }
    }
    closeContextMenu()
  }

  const contextMenuItems =
    contextMenu.type === 'icon' ? ICON_CONTEXT_MENU_ITEMS : DESKTOP_CONTEXT_MENU_ITEMS

  return (
    <section 
      ref={mainScreenRef}
      className="screen-card main-screen"
      onClick={handleDesktopBackgroundClick}
    >
      <WindowsContainer />
      <div
        ref={startMenuRef}
        className={`startmenu${isStartMenuOpen ? ' active' : ''}`}
        style={
          isStartMenuOpen
            ? {
                visibility: 'visible',
                opacity: 1,
              }
            : undefined
        }
      >
        <div className="menutopbar">
          <img
            decoding="async"
            src="./assets/gui/boot/userlogin.png"
            alt="User"
            className="userpicture"
          />
          <span className="username">Shamlan</span>
        </div>
       
        <div className="start-menu-middle">
          <div className="middle-section middle-left">
            <ul className="menu-items">
              <li
                className="menu-item"
                id="menu-projects"
                data-action="open-program"
                data-program-name="projects"
                tabIndex={0}
                aria-disabled="false"
                onClick={() => handleOpenProgram('projects')}
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/projects.webp"
                  alt="My Projects"
                />
                <div className="item-content">
                  <span className="item-title projects-bold">Shamlan's Socials</span>
                  <span className="item-description">View my work</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-contact"
                data-action="open-program"
                data-program-name="contact"
                tabIndex={0}
                aria-disabled="false"
                onClick={() => handleOpenProgram('contact')}
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/contact.webp"
                  alt="Contact Me"
                />
                <div className="item-content">
                  <span className="item-title">E-mail Shamlan</span>
                  <span className="item-description">Send me a message</span>
                </div>
              </li>
              <li className="menu-divider">
                <hr className="divider" />
              </li>
              {/* <li
                className="menu-item"
                id="menu-about"
                data-action="open-program"
                data-program-name="about"
                tabIndex={0}
                aria-disabled="false"
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/about.webp"
                  alt="About Me"
                />
                <div className="item-content">
                  <span className="item-title">About Me</span>
                </div>
              </li> */}
             <li
                className="menu-item"
                id="menu-paint"
                data-action="open-program"
                data-program-name="paint"
                tabIndex={0}
                aria-disabled="false"
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/MSN Messenger.png"
                  alt="Paint"
                />
                <div className="item-content">
                  <span className="item-title">Shamlan's Messenger</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-mediaPlayer"
                data-action="open-program"
                data-program-name="mediaPlayer"
                tabIndex={0}
                aria-disabled="false"
              >
                <img
                  decoding="async"
                  src="./assets/gui/start-menu/mediaPlayer.webp"
                  alt="Media Player"
                />
                <div className="item-content">
                  <span className="item-title">Shamlan Media Player</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-paint"
                data-action="open-program"
                data-program-name="paint"
                tabIndex={0}
                aria-disabled="false"
              >
                <img
                  decoding="async"
                  src="./assets/gui/start-menu/paint.webp"
                  alt="Paint"
                />
                <div className="item-content">
                  <span className="item-title">Paint</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-paint"
                data-action="open-program"
                data-program-name="paint"
                tabIndex={0}
                aria-disabled="false"
              >
                <img
                  decoding="async"
                  src="./assets/gui/icons/Command Prompt.webp"
                  alt="Paint"
                />
                <div className="item-content">
                  <span className="item-title">Command Prompt</span>
                </div>
              </li>
            
             
             
            </ul>
            <div className="all-programs-container">
            <li className="menu-divider">
                <hr className="divider" />
              </li>
              <div
                className="all-programs-button"
                id="menu-all-programs"
                data-action="toggle-all-programs"
                ref={allProgramsTriggerRef}
                onMouseEnter={handleAllProgramsEnter}
                onMouseLeave={handleAllProgramsLeave}
              >
                <span>All Programs</span>
                <img
                  decoding="async"
                  loading="lazy"
                  src="./assets/gui/start-menu/arrow.webp"
                  alt="All Programs"
                />
              </div>
            </div>
          </div>
          <div className="middle-section middle-right">
            <ul className="menu-items">
              
              <li
                className="menu-item"
                id="menu-instagram"
                data-action="open-url"
                data-url="https://www.instagram.com/mitchivin"
                tabIndex={0}
                aria-disabled="false"
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/My Documents.png"
                  alt="Instagram"
                />
                <div className="item-content">
                  <span className="item-title">My Documents</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-instagram"
                data-action="open-url"
                data-url="https://www.instagram.com/mitchivin"
                tabIndex={0}
                aria-disabled="false"
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/My Pictures.png"
                  alt="Instagram"
                />
                <div className="item-content">
                  <span className="item-title">My Pictures</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-instagram"
                data-action="open-url"
                data-url="https://www.instagram.com/mitchivin"
                tabIndex={0}
                aria-disabled="false"
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/My Videos.png"
                  alt="Instagram"
                />
                <div className="item-content">
                  <span className="item-title">My Videos</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-instagram"
                data-action="open-url"
                data-url="https://www.instagram.com/mitchivin"
                tabIndex={0}
                aria-disabled="false"
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/My Music.png"
                  alt="Instagram"
                />
                <div className="item-content">
                  <span className="item-title">My Music</span>
                </div>
              </li><li
                className="menu-item"
                id="menu-instagram"
                data-action="open-url"
                data-url="https://www.instagram.com/mitchivin"
                tabIndex={0}
                aria-disabled="false"
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/mycomputer.png"
                  alt="Instagram"
                />
                <div className="item-content">
                  <span className="item-title">My Computer</span>
                </div>
              </li>
              
              <li className="menu-divider divider-darkblue">
                <hr className="divider" />
              </li>
              <li
                className="menu-item"
                id="menu-program4"
                data-action="toggle-recently-used"
                style={{ position: 'relative', width: '100%' }}
                onMouseEnter={handleRecentlyUsedEnter}
                onMouseLeave={handleRecentlyUsedLeave}
                ref={recentlyUsedTriggerRef}
              >
                <img
                  decoding="async"
                  loading="lazy"
                  src="./assets/gui/start-menu/recently-used.webp"
                  alt="Recently Used"
                />
                <div className="item-content">
                  <span className="item-title">Recently Used</span>
                </div>
                <span
                  className="mut-menu-arrow"
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%) scaleX(0.5)',
                    fontSize: 10,
                  }}
                >
                  ►
                </span>
              </li>
              <li className="menu-divider divider-darkblue">
                <hr className="divider" />
              </li>
              <li
                className="menu-item"
                id="menu-cmd"
                data-action="open-program"
                data-program-name="cmd"
                tabIndex={0}
                aria-disabled="false"
              >
                <img
                  decoding="async"
                  src="./assets/gui/icons/Help and Support.webp"
                  alt="Command Prompt"
                />
                <div className="item-content">
                  <span className="item-title">Help and Support</span>
                </div>
              </li>
            
              <li
                className="menu-item"
                id="menu-cmd"
                data-action="open-program"
                data-program-name="cmd"
                tabIndex={0}
                aria-disabled="false"
              >
                <img
                  decoding="async"
                  src="./assets/gui/icons/Search.png"
                  alt="Command Prompt"
                />
                <div className="item-content">
                  <span className="item-title">Search</span>
                </div>
              </li>
              
              
             
            </ul>
          </div>
        </div>
        <div className="start-menu-footer">
          <div className="footer-buttons">
            <div className="footer-button" id="btn-log-off" data-action="log-off">
              <img
                decoding="async"
                loading="lazy"
                src="./assets/gui/start-menu/logoff.webp"
                alt="Log Off"
              />
              <span>Log Off</span>
            </div>
            <div className="footer-button" id="btn-shut-down" data-action="shut-down">
              <img
                decoding="async"
                loading="lazy"
                src="./assets/gui/start-menu/shutdown.webp"
                alt="Shut Down"
              />
              <span>Shut Down</span>
            </div>
          </div>
        </div>
      </div>
      <div 
        ref={desktopIconsRef} 
        className={`desktop-icons${isDesktopRefreshing ? ' refreshing' : ''}`} 
        id="desktop-icons" 
        style={desktopIconStyle}
        onContextMenu={handleDesktopIconsContainerContextMenu}
        onClick={handleDesktopIconsContainerClick}
      >
        {desktopIconsData.map((icon) => {
          const position = iconPositions[icon.name] || getDefaultPosition(desktopIconsData.indexOf(icon))
          const isDragging = draggingIcon === icon.name
          
          return (
            <Draggable
              key={icon.name}
              nodeRef={iconRefs[icon.name]}
              position={position}
              onStart={() => handleIconDragStart(icon.name)}
              onStop={(_e, data) => handleIconDragStop(icon.name, data)}
              bounds="parent"
            >
              <div
                ref={iconRefs[icon.name]}
                className={`desktop-icon${
                  selectedDesktopIcon === icon.name ? ' selected' : ''
                }${isDragging ? ' dragging' : ''}`}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                }}
                onClick={(e) => {
                  // Stop propagation to prevent container click handler from firing
                  e.stopPropagation()
                  // Only activate on single click if not dragging
                  if (!isDragging && e.detail === 1) {
                    setTimeout(() => {
                      if (draggingIcon !== icon.name) {
                        handleDesktopIconActivate(icon.name)
                      }
                    }, 100)
                  }
                }}
                onDoubleClick={() => {
                  handleOpenProgram(icon.name)
                }}
                onContextMenu={(event) => handleDesktopIconContextMenu(event, icon.name)}
                onKeyDown={(event) => handleDesktopIconKeyDown(event, icon.name)}
                aria-label={`Open ${icon.label}`}
                role="button"
                tabIndex={0}
                data-program-name={icon.name}
              >
                <div className="desktop-icon-content">
                  <img alt={icon.alt} src={icon.image} loading="eager" draggable="false" />
                  <span>{icon.label}</span>
                </div>
              </div>
            </Draggable>
          )
        })}
      </div>
      <div
        className="all-programs-menu"
        style={{
          display: isAllProgramsOpen ? 'block' : 'none',
          visibility: isAllProgramsOpen ? 'visible' : 'hidden',
          left: `${allProgramsMenuPosition.left}px`,
          top: `${allProgramsMenuPosition.top}px`,
          position: 'absolute',
        }}
        onMouseEnter={handleAllProgramsEnter}
        onMouseLeave={handleAllProgramsLeave}
        ref={allProgramsMenuRef}
      >
        <ul className="all-programs-items">
          <li
            className="all-programs-item"
            data-action="open-program"
            data-program-name="mediaPlayer"
          >
            <img
              decoding="async"
              src="./assets/gui/icons/Start Menu Programs.png"
              alt="Media Player"
            />
            Accessories
          </li> 
          <li
            className="all-programs-item"
            style={{ position: 'relative', width: '100%' }}
            ref={gamesTriggerRef}
            onMouseEnter={handleGamesEnter}
            onMouseLeave={handleGamesLeave}
          >
            <img
              decoding="async"
              src="./assets/gui/icons/Start Menu Programs.png"
              alt="Media Player"
            />
            <span style={{ marginLeft: 6 }}>Games</span>
            <span
              className="mut-menu-arrow"
              style={{
                position: 'absolute',
                right: 8,
                top: '50%',
                transform: 'translateY(-50%) scaleX(0.5)',
                fontSize: 10,
              }}
            >
              ►
            </span>
          </li>
        

          <li className="all-programs-separator" />
        <li
            className="all-programs-item"
            data-action="open-program"
            data-program-name="about"
          >
            <img
              decoding="async"
              src="./assets/gui/desktop/mycomputer.png"
              alt="About Me"
            />
            My computer
          </li>
          {/* <li
            className="all-programs-item"
            data-action="open-program"
            data-program-name="about"
          >
            <img
              decoding="async"
              src="./assets/gui/desktop/about.webp"
              alt="About Me"
            />
            About Me
          </li> */}
          <li
            className="all-programs-item"
            data-action="open-program"
            data-program-name="projects"
          >
            <img
              decoding="async"
              src="./assets/gui/desktop/projects.webp"
              alt="My Projects"
            />
            Shamlan's Socials
          </li>
      
          <li
            className="all-programs-item"
            data-action="open-program"
            data-program-name="contact"
          >
            <img
              decoding="async"
              src="./assets/gui/desktop/contact.webp"
              alt="Contact Me"
            />
            E-mail Shamlan
          </li>
        
          

          <li
            className="all-programs-item"
            data-action="open-program"
            data-program-name="mediaPlayer"
          >
            <img
              decoding="async"
              src="./assets/gui/start-menu/mediaPlayer.webp"
              alt="Media Player"
            />
            Shamlan Media Player
          </li> 
         
          
          <li
            className="all-programs-item"
            data-action="open-program"
            data-program-name="paint"
          >
            <img
              decoding="async"
              src="./assets/gui/start-menu/paint.webp"
              alt="Paint"
            />
            Paint
          </li>
          <li
            className="all-programs-item"
            data-action="open-program"
            data-program-name="cmd"
          >
            <img
              decoding="async"
              src="./assets/gui/start-menu/cmd.webp"
              alt="Command Prompt"
            />
            Command Prompt
          </li>
         
        </ul>
      </div>
      <div
        className="games-menu"
        style={{
          display: isGamesOpen ? 'block' : 'none',
          visibility: isGamesOpen ? 'visible' : 'hidden',
          left: `${gamesMenuPosition.left}px`,
          top: `${gamesMenuPosition.top}px`,
          position: 'absolute',
        }}
        onMouseEnter={handleGamesEnter}
        onMouseLeave={handleGamesLeave}
        ref={gamesMenuRef}
      >
        <ul className="games-items">
          <li
            className="games-item"
            data-action="open-program"
            data-program-name="minesweeper"
            onClick={() => handleOpenProgram('minesweeper')}
          >
            <img
              decoding="async"
              src="./assets/gui/minesweaper/Minesweeper.png"
              alt="Minesweeper"
            />
            Minesweeper
          </li>
          <li
            className="games-item"
            data-action="open-program"
            data-program-name="pinball"
            onClick={() => handleOpenProgram('pinball')}
          >
            <img
              decoding="async"
              src="./assets/gui/space-cadet/desktop-icon.png"
              alt="3D Pinball for Windows - Space Cadet"
            />
            Pinball
          </li>
        </ul>
      </div>
      <div
        className="recently-used-menu"
        style={{
          display: isRecentlyUsedOpen ? 'block' : 'none',
          visibility: isRecentlyUsedOpen ? 'visible' : 'hidden',
          left: `${recentlyUsedMenuPosition.left}px`,
          top: `${recentlyUsedMenuPosition.top}px`,
          position: 'absolute',
        }}
        onMouseEnter={handleRecentlyUsedEnter}
        onMouseLeave={handleRecentlyUsedLeave}
        ref={recentlyUsedMenuRef}
      >
        <ul className="recently-used-items">
          <li
            className="recently-used-item disabled"
            data-action="open-program"
            data-program-name="program3"
          >
          
            (Empty)
          </li>
         
          
        </ul>
      </div>
      <div className="taskbar">
        <button
          ref={startButtonRef}
          aria-label="Open Start Menu"
          id="start-button"
          className="non-interactive start-button"
          onClick={toggleStartMenu}
        >
          <img alt="Start" src={isStartMenuOpen ? "assets/gui/taskbar/start-pressed.webp" : "assets/gui/taskbar/start-button.webp"} />
        </button>
        <div className="taskbar-programs">
        <img
                alt="return desktop"
                src="./assets/gui/taskbar/Desktop.png"
                className="interactive tray-crt-toggle quick-access"
                aria-label="Desktop"
                data-tooltip="Desktop"
                role="button"
                tabIndex={0}
                onClick={handleDesktopButtonClick}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleDesktopButtonClick()
                  }
                }}
              />
          {windows.map((window) => {
              const isActive = getActiveWindow()?.id === window.id
              return (
                <div
                  key={window.id}
                  className={`taskbar-item ${isActive ? 'active' : ''} ${window.minimized ? 'minimized' : ''}`}
                  id={`taskbar-${window.id}`}
                  data-window-id={window.id}
                  data-program-id={window.id}
                  style={{ display: 'flex', width: '168px' }}
                  onClick={() => handleTaskbarItemClick(window.id)}
                >
                  <img decoding="async" src={window.icon} alt={window.title} />
                  <span>{window.title}</span>
                </div>
              )
            })}
        </div>
        <div className="system-tray">
          <img
            alt="System Tray"
            src="./assets/gui/taskbar/system-tray.webp"
            className="system-tray-bg"
          />
          <div className="tray-content">
            <div className="tray-icons">
              <img
                alt="Welcome Icon"
                src="./assets/gui/taskbar/welcome.webp"
                className="interactive tray-welcome-icon"
                aria-label="Show welcome message"
                data-tooltip="Click to view 'Welcome'"
                role="button"
                tabIndex={0}
              />
              <img
                alt="CRT Toggle"
                src="./assets/gui/taskbar/Volume.png"
                className="interactive tray-crt-toggle"
                aria-label="Toggle CRT effects"
                data-tooltip="CRT Effects: ON"
                role="button"
                tabIndex={0}
              />
              <img
                alt="CRT Toggle"
                src="./assets/gui/taskbar/crt.webp"
                className="interactive tray-crt-toggle"
                aria-label="Toggle CRT effects"
                data-tooltip="CRT Effects: ON"
                role="button"
                tabIndex={0}
              />
              <img
                ref={fullscreenIconRef}
                alt="Fullscreen"
                src="./assets/gui/taskbar/fullscreen.webp"
                className="interactive desktop-only tray-fullscreen-icon"
                aria-label={isFullscreen ? "Exit fullscreen mode" : "Enter fullscreen mode"}
                data-tooltip={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
                role="button"
                tabIndex={0}
                onClick={toggleFullscreen}
                onMouseEnter={handleFullscreenIconMouseEnter}
                onMouseLeave={handleFullscreenIconMouseLeave}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    toggleFullscreen()
                  }
                }}
              />
              {isFullscreenTooltipVisible && (
                <div
                  className="dynamic-tooltip dynamic-tooltip-style"
                  style={{
                    display: 'block',
                    top: `${fullscreenTooltipPosition.top}px`,
                    left: `${fullscreenTooltipPosition.left}px`,
                    transform: 'translateX(-50%)', // Center the tooltip horizontally
                  }}
                >
                  {isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
                </div>
              )}
            </div>

            <div className="time" aria-label="Current time" aria-live="polite">
              1:00 PM
            </div>
          </div>
        </div>
      </div>
      <DesktopContextMenu
        state={contextMenu}
        items={contextMenuItems}
        onSelect={handleContextMenuSelect}
      />
    </section>
  )
}

export default MainScreen

