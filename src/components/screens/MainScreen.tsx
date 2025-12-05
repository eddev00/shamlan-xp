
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
  {
    name: 'paint',
    label: 'Paint',
    alt: 'Paint',
    image: './assets/gui/start-menu/paint.webp',
  },
  {
    name: 'wmp',
    label: 'Windows Media Player',
    alt: 'Windows Media Player',
    image: './assets/gui/start-menu/mediaPlayer.webp',
  },
  {
    name: 'sample-picture',
    label: 'Sample Picture',
    alt: 'Sample Picture',
    image: './assets/gui/icons/JPG.png',
  },
  {
    name: 'picture-065b8ac',
    label: '065b8ac4550d9c27668458e77fe201ae.jpg',
    alt: 'Picture',
    image: './assets/gui/icons/JPG.png',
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
  const [selectedIcons, setSelectedIcons] = useState<Set<string>>(new Set())
  const [isSelecting, setIsSelecting] = useState(false)
  const [selectionBox, setSelectionBox] = useState<{
    startX: number
    startY: number
    endX: number
    endY: number
  } | null>(null)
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
  const [originalDragPositions, setOriginalDragPositions] = useState<Record<string, IconPosition>>({})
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
  const isSelectingRef = useRef(false)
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

  const handleDesktopIconActivate = (iconName: string, event?: ReactMouseEvent) => {
    // Only select if not dragging
    if (!draggingIcon || draggingIcon !== iconName) {
      // Handle multi-select with Ctrl/Cmd key
      if (event && (event.ctrlKey || event.metaKey)) {
        setSelectedIcons((prev) => {
          const newSet = new Set(prev)
          if (newSet.has(iconName)) {
            newSet.delete(iconName)
            if (newSet.size === 0) {
              setSelectedDesktopIcon(null)
            } else {
              setSelectedDesktopIcon(Array.from(newSet)[0])
            }
          } else {
            newSet.add(iconName)
            setSelectedDesktopIcon(iconName)
          }
          return newSet
        })
      } else {
        // Single select
        setSelectedDesktopIcon(iconName)
        setSelectedIcons(new Set([iconName]))
      }
    }
  }

  const handleOpenProgram = (programName: string) => {
    // Close start menu and any submenus when launching a program
    setIsStartMenuOpen(false)
    setIsRecentlyUsedOpen(false)
    setIsAllProgramsOpen(false)
    setIsGamesOpen(false)

    // Special desktop-only sample picture icon opens the image viewer directly
    if (programName === 'sample-picture') {
      openWindow({
        program: 'imageviewer',
        title: 'Sample Picture - Windows Picture and Fax Viewer',
        icon: './assets/gui/icons/JPG.png',
        width: 720,
        height: 540,
        x: 100 + windows.length * 30,
        y: 50 + windows.length * 30,
        minimized: false,
        maximized: false,
        payload: {
          images: [
            {
              name: 'Bliss.jpg',
              src: '/assets/bgs/bliss.jpg',
              filePath: 'C:/Sample Pictures/Bliss.jpg',
            },
          ],
          currentIndex: 0,
        },
      })
      return
    }

    if (programName === 'picture-065b8ac') {
      openWindow({
        program: 'imageviewer',
        title: '065b8ac4550d9c27668458e77fe201ae.jpg - Windows Picture and Fax Viewer',
        icon: './assets/gui/icons/JPG.png',
        width: 720,
        height: 540,
        x: 100 + windows.length * 30,
        y: 50 + windows.length * 30,
        minimized: false,
        maximized: false,
        payload: {
          images: [
            {
              name: '065b8ac4550d9c27668458e77fe201ae.jpg',
              src: '/assets/gui/065b8ac4550d9c27668458e77fe201ae.jpg',
              filePath: 'C:/Sample Pictures/065b8ac4550d9c27668458e77fe201ae.jpg',
            },
          ],
          currentIndex: 0,
        },
      })
      return
    }

    const existingWindow = windows.find((w) => w.program === programName)
    if (existingWindow) {
      if (existingWindow.minimized) {
        restoreWindow(existingWindow.id)
      }
      focusWindow(existingWindow.id)
      return
    }

    const icon = desktopIconsData.find((i) => i.name === programName)
    
    // Default window config - will be overridden by specific program configs
    let windowConfig: Parameters<typeof openWindow>[0] = {
      program: programName,
      title: icon?.label || programName,
      icon: icon?.image || './assets/gui/icons/Generic Document.png',
      width: 800,
      height: 600,
      x: 100 + windows.length * 30,
      y: 50 + windows.length * 30,
      minimized: false,
      maximized: false,
    }
    
    // If program is not in desktopIconsData, handle it separately
    if (!icon && programName !== 'cmd' && programName !== 'paint' && programName !== 'wmp' && programName !== 'mediaplayer') {
      return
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
    } else if (programName === 'paint') {
      // Paint application
      windowConfig = {
        ...windowConfig,
        width: 800,
        height: 600,
        title: 'Untitled - Paint',
        icon: './assets/gui/start-menu/paint.webp',
      }
    } else if (programName === 'cmd') {
      // Command Prompt
      windowConfig = {
        ...windowConfig,
        width: 640,
        height: 400,
        title: 'C:\\WINDOWS\\system32\\cmd.exe',
        icon: './assets/gui/icons/Command Prompt.webp',
      }
    } else if (programName === 'wmp' || programName === 'mediaplayer') {
      // Windows Media Player
      windowConfig = {
        ...windowConfig,
        width: 640,
        height: 500,
        title: 'Windows Media Player',
        icon: './assets/gui/start-menu/mediaPlayer.webp',
        program: 'wmp',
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
          icon: icon?.image || '',
          title: 'https://www.myprojects.com',
          address: 'https://www.myprojects.com',
        },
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
    
    // If this icon is not in the selected set, select only this one
    if (!selectedIcons.has(iconName)) {
      setSelectedDesktopIcon(iconName)
      setSelectedIcons(new Set([iconName]))
    }
    
    // Store original positions for all selected icons
    const iconsToMove = selectedIcons.has(iconName) ? Array.from(selectedIcons) : [iconName]
    const originalPositions: Record<string, IconPosition> = {}
    iconsToMove.forEach((name) => {
      originalPositions[name] = iconPositions[name] || getDefaultPosition(desktopIconsData.findIndex(i => i.name === name))
    })
    setOriginalDragPositions(originalPositions)
    setOriginalDragPosition(originalPositions[iconName] || null)
  }

  const handleIconDrag = (iconName: string, data: DraggableData) => {
    if (!selectedIcons.has(iconName) || selectedIcons.size === 1) {
      // Single icon drag - no special handling needed
      return
    }

    // Multi-icon drag: calculate offset from original position
    const originalPos = originalDragPositions[iconName]
    if (!originalPos) return

    const deltaX = data.x - originalPos.x
    const deltaY = data.y - originalPos.y

    // Update positions for all selected icons based on their original positions
    setIconPositions((prev) => {
      const newPositions = { ...prev }
      selectedIcons.forEach((name) => {
        if (name !== iconName) {
          const origPos = originalDragPositions[name]
          if (origPos) {
            const newX = origPos.x + deltaX
            const newY = origPos.y + deltaY
            // Keep within bounds (will be snapped on stop)
            newPositions[name] = {
              x: Math.max(0, newX),
              y: Math.max(0, newY),
            }
          }
        }
      })
      return newPositions
    })
  }

  const handleIconDragStop = (iconName: string, data: DraggableData) => {
    const snapped = snapToGrid(data.x, data.y)
    
    // Calculate the offset from original position for multi-icon movement
    const originalPos = originalDragPositions[iconName]
    const deltaX = originalPos ? snapped.x - originalPos.x : 0
    const deltaY = originalPos ? snapped.y - originalPos.y : 0

    setIconPositions((prev) => {
      const newPositions = { ...prev }
      
      // Update the dragged icon
      const finalPosition = isPositionOccupied(snapped, iconName, prev) && originalDragPosition
        ? originalDragPosition
        : snapped
      newPositions[iconName] = finalPosition

      // If multiple icons are selected, move them all by the same offset from their original positions
      if (selectedIcons.has(iconName) && selectedIcons.size > 1 && originalPos) {
        selectedIcons.forEach((name) => {
          if (name !== iconName) {
            const origPos = originalDragPositions[name]
            if (origPos) {
              const newPos = {
                x: origPos.x + deltaX,
                y: origPos.y + deltaY,
              }
              const snappedPos = snapToGrid(newPos.x, newPos.y)
              
              // Check if the new position is occupied by a non-selected icon
              const isOccupied = Object.entries(prev).some(
                ([otherName, otherPos]) =>
                  !selectedIcons.has(otherName) &&
                  otherPos.x === snappedPos.x &&
                  otherPos.y === snappedPos.y
              )
              
              if (!isOccupied) {
                newPositions[name] = snappedPos
              } else {
                // If occupied, revert to original position
                newPositions[name] = origPos
              }
            }
          }
        })
      }
      
      saveIconPositions(newPositions)
      return newPositions
    })
    
    setDraggingIcon(null)
    setOriginalDragPosition(null)
    setOriginalDragPositions({})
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

  // Handle mouse up globally to complete zone selection
  useEffect(() => {
    const handleGlobalMouseUp = (event: MouseEvent) => {
      if (isSelecting || isSelectingRef.current) {
        // Prevent click events from firing after selection
        event.preventDefault()
        event.stopPropagation()
        setIsSelecting(false)
        // Keep the ref true for a bit to prevent click handlers from clearing selection
        setTimeout(() => {
          isSelectingRef.current = false
        }, 50)
        setSelectionBox(null)
      }
    }

    document.addEventListener('mouseup', handleGlobalMouseUp, true)
    return () => document.removeEventListener('mouseup', handleGlobalMouseUp, true)
  }, [isSelecting])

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
      // Don't clear selection if we just finished a zone selection
      if (isSelectingRef.current) {
        return
      }

      const target = event.target as Node
      
      // Check if clicking on a window
      const isWindow = (target as HTMLElement).closest?.('.app-window, #windows-container')
      
      // Deselect icons if clicking anywhere except on desktop icons
      if (
        (selectedDesktopIcon || selectedIcons.size > 0) &&
        desktopIconsRef.current &&
        !desktopIconsRef.current.contains(target)
      ) {
        setSelectedDesktopIcon(null)
        setSelectedIcons(new Set())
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
  }, [selectedDesktopIcon, selectedIcons.size, blurAllWindows])

  // Handle clicks on desktop background to deselect icons and blur windows
  const handleDesktopBackgroundClick = (event: React.MouseEvent) => {
    // Only deselect if clicking directly on the background, not on child elements
    if (event.target === event.currentTarget) {
      setSelectedDesktopIcon(null)
      setSelectedIcons(new Set())
      blurAllWindows()
    }
  }

  // Zone selection handlers
  const handleDesktopMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    // Only start selection if clicking on desktop background (not on icons or windows)
    const target = event.target as HTMLElement
    
    // Don't start selection if clicking on taskbar, start menu, or windows
    if (
      target.closest('.taskbar') ||
      target.closest('.startmenu') ||
      target.closest('.app-window') ||
      target.closest('#windows-container')
    ) {
      return
    }

    // Check if clicking on desktop background (not on an icon or icon content)
    const isIcon = target.closest('.desktop-icon')
    const isIconContent = target.closest('.desktop-icon-content')
    
    // Only start selection if clicking directly on the container or empty space
    if (!isIcon && !isIconContent && desktopIconsRef.current) {
      // Check if we're clicking on the container itself or empty space
      if (target === event.currentTarget || target === desktopIconsRef.current || target.classList.contains('desktop-icons')) {
        // Prevent default to avoid triggering click handlers
        event.preventDefault()
        event.stopPropagation()
        // Start zone selection
        const rect = desktopIconsRef.current.getBoundingClientRect()
        const startX = event.clientX - rect.left
        const startY = event.clientY - rect.top
        setIsSelecting(true)
        isSelectingRef.current = true
        setSelectionBox({ startX, startY, endX: startX, endY: startY })
        // Don't clear selection here - we'll update it as we drag
      }
    }
  }

  const handleDesktopMouseMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (isSelecting && selectionBox && desktopIconsRef.current) {
      const rect = desktopIconsRef.current.getBoundingClientRect()
      const endX = event.clientX - rect.left
      const endY = event.clientY - rect.top
      setSelectionBox((prev) => prev ? { ...prev, endX, endY } : null)

      // Calculate selection box bounds
      const left = Math.min(selectionBox.startX, endX)
      const top = Math.min(selectionBox.startY, endY)
      const right = Math.max(selectionBox.startX, endX)
      const bottom = Math.max(selectionBox.startY, endY)

      // Check which icons intersect with the selection box
      const selected = new Set<string>()
      desktopIconsData.forEach((icon) => {
        const iconRef = iconRefs[icon.name].current
        if (iconRef) {
          const iconRect = iconRef.getBoundingClientRect()
          const iconLeft = iconRect.left - rect.left
          const iconTop = iconRect.top - rect.top
          const iconRight = iconLeft + iconRect.width
          const iconBottom = iconTop + iconRect.height

          // Check if icon intersects with selection box
          if (
            iconLeft < right &&
            iconRight > left &&
            iconTop < bottom &&
            iconBottom > top
          ) {
            selected.add(icon.name)
          }
        }
      })

      // Update selection - this will persist after mouse up
      setSelectedIcons(selected)
      if (selected.size === 1) {
        setSelectedDesktopIcon(Array.from(selected)[0])
      } else if (selected.size > 1) {
        setSelectedDesktopIcon(null) // Multiple selected, no single selection
      } else {
        setSelectedDesktopIcon(null)
      }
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
    // Don't clear selection if we just finished a zone selection
    // The selection state will be preserved from handleDesktopMouseMove
    if (isSelecting || isSelectingRef.current) {
      event.preventDefault()
      event.stopPropagation()
      return
    }

    // Check if we clicked directly on the container (empty space) and not on an icon
    const target = event.target as HTMLElement
    // If clicking on the container itself (empty space), deselect and blur windows
    if (target === event.currentTarget) {
      setSelectedDesktopIcon(null)
      setSelectedIcons(new Set())
      blurAllWindows()
      return
    }
    // If clicking on something that's not an icon or icon content, deselect and blur windows
    const isIcon = target.closest('.desktop-icon')
    if (!isIcon) {
      setSelectedDesktopIcon(null)
      setSelectedIcons(new Set())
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
                id="menu-messenger"
                data-action="open-program"
                data-program-name="messenger"
                tabIndex={0}
                aria-disabled="false"
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/MSN Messenger.png"
                  alt="Messenger"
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
                onClick={() => handleOpenProgram('paint')}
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
                id="menu-cmd"
                data-action="open-program"
                data-program-name="cmd"
                tabIndex={0}
                aria-disabled="false"
                onClick={() => handleOpenProgram('cmd')}
              >
                <img
                  decoding="async"
                  src="./assets/gui/icons/Command Prompt.webp"
                  alt="Command Prompt"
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
              </li>              <li
                className="menu-item"
                id="menu-mycomputer"
                data-action="open-program"
                data-program-name="mycomputer"
                tabIndex={0}
                aria-disabled="false"
                onClick={() => handleOpenProgram('mycomputer')}
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/mycomputer.png"
                  alt="My Computer"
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
        onMouseDown={handleDesktopMouseDown}
        onMouseMove={handleDesktopMouseMove}
        onMouseLeave={() => {
          // Only clear selection box on mouse leave, but keep the selected icons
          if (isSelecting) {
            setIsSelecting(false)
            setSelectionBox(null)
            isSelectingRef.current = false
          }
        }}
      >
        {selectionBox && (
          <div
            className="selection-box"
            style={{
              left: `${Math.min(selectionBox.startX, selectionBox.endX)}px`,
              top: `${Math.min(selectionBox.startY, selectionBox.endY)}px`,
              width: `${Math.abs(selectionBox.endX - selectionBox.startX)}px`,
              height: `${Math.abs(selectionBox.endY - selectionBox.startY)}px`,
            }}
          />
        )}
        {desktopIconsData.map((icon) => {
          const position = iconPositions[icon.name] || getDefaultPosition(desktopIconsData.indexOf(icon))
          const isDragging = draggingIcon === icon.name
          
          return (
            <Draggable
              key={icon.name}
              nodeRef={iconRefs[icon.name]}
              position={position}
              onStart={() => handleIconDragStart(icon.name)}
              onDrag={(_e, data) => handleIconDrag(icon.name, data)}
              onStop={(_e, data) => handleIconDragStop(icon.name, data)}
              bounds="parent"
            >
              <div
                ref={iconRefs[icon.name]}
                className={`desktop-icon${
                  selectedDesktopIcon === icon.name || selectedIcons.has(icon.name) ? ' selected' : ''
                }${isDragging ? ' dragging' : ''}${selectedIcons.has(icon.name) ? ' multi-selected' : ''}`}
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
                        handleDesktopIconActivate(icon.name, e)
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
            data-program-name="mycomputer"
            onClick={() => handleOpenProgram('mycomputer')}
          >
            <img
              decoding="async"
              src="./assets/gui/desktop/mycomputer.png"
              alt="My Computer"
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
            onClick={() => handleOpenProgram('paint')}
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
            onClick={() => handleOpenProgram('cmd')}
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

