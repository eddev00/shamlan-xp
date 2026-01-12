import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type {
  CSSProperties,
  KeyboardEvent,
  MouseEvent as ReactMouseEvent,
  TouchEvent as ReactTouchEvent,
  RefObject,
} from "react";
import { default as Draggable } from "react-draggable";
import type { DraggableData } from "react-draggable";
import { useWindows } from "../../contexts/WindowContext";
import { WindowsContainer } from "../windows/WindowsContainer";
import {
  DesktopContextMenu,
  type DesktopContextMenuState,
  type ContextMenuItem,
} from "../desktop/DesktopContextMenu";
import {
  getDesktopIcons,
  getDesktopConfig,
  initializeDesktopConfig,
} from "../../config/desktopConfig";
import {
  getSocialLinksConfig,
  initializeSocialLinksConfig,
} from "../../config/socialLinksConfig";
import type { NotepadPayload } from "../windows/notepad/Notepad";
import type { PDFReaderPayload } from "../windows/pdf-reader/PDFReader";
import { ShutdownModal } from "../ShutdownModal";
import { MSNNotification } from "../msn/MSNNotification";
import "../../styles/gui/taskbar.css";
import "../../styles/gui/startMenu.css";
import "../../styles/gui/desktop.css";
import "../../styles/themes/_window.scss";
import "../../styles/main.css";
import "../../styles/utils/contextMenu.css";

const DESKTOP_CONTEXT_MENU_ITEMS: ContextMenuItem[] = [
  { id: "desktop-refresh", label: "Refresh" },
  { id: "desktop-arrange-separator", separator: true },
  { id: "desktop-arrange", label: "Arrange Icons", disabled: true },
  { id: "desktop-new-separator", separator: true },
  { id: "desktop-new", label: "New", disabled: true },
  { id: "desktop-properties-separator", separator: true },
  { id: "desktop-properties", label: "Properties", disabled: true },
];

const ICON_CONTEXT_MENU_ITEMS: ContextMenuItem[] = [
  { id: "icon-open", label: "Open" },
  { id: "icon-open-new", label: "Open in New Window", disabled: true },
  { id: "icon-separator-launch", separator: true },
  { id: "icon-create-shortcut", label: "Create Shortcut", disabled: true },
  { id: "icon-delete", label: "Delete", shortcut: "Del", disabled: true },
  { id: "icon-rename", label: "Rename", shortcut: "F2", disabled: true },
  { id: "icon-separator-details", separator: true },
  { id: "icon-properties", label: "Properties" },
];

type IconPosition = {
  x: number;
  y: number;
};

// Grid configuration - matches CSS variables
const GRID_CELL_SIZE = 110; // --desktop-icon-cell-size
const GRID_GAP = 6; // grid-gap from CSS
const GRID_STEP = GRID_CELL_SIZE + GRID_GAP;
const DESKTOP_PADDING_X = 2; // from CSS padding
const DESKTOP_PADDING_Y = 2; // from CSS padding

// Calculate grid position from pixel coordinates (allows negative/out-of-bounds values)
const snapToGrid = (x: number, y: number): IconPosition => {
  const gridX = Math.round((x - DESKTOP_PADDING_X) / GRID_STEP);
  const gridY = Math.round((y - DESKTOP_PADDING_Y) / GRID_STEP);
  return {
    x: gridX * GRID_STEP + DESKTOP_PADDING_X,
    y: gridY * GRID_STEP + DESKTOP_PADDING_Y,
  };
};

// Check if a position is within valid bounds
const isPositionValid = (pos: IconPosition, containerRef: HTMLElement | null): boolean => {
  if (!containerRef) return false;
  const rect = containerRef.getBoundingClientRect();
  // Check if position is within container bounds
  // Account for icon width and height (including text that may wrap)
  // Icons are 110px wide, and height can be up to ~110px (icon + text)
  const iconWidth = GRID_CELL_SIZE;
  const iconHeight = GRID_CELL_SIZE; // Approximate, actual may be slightly more due to text
  return pos.x >= DESKTOP_PADDING_X && 
         pos.y >= DESKTOP_PADDING_Y &&
         pos.x + iconWidth <= rect.width &&
         pos.y + iconHeight <= rect.height;
};

// Get default position for an icon based on its index
// Icons wrap to multiple columns when they don't fit vertically
// Returns null if the position would be off-screen
const getDefaultPosition = (index: number, containerRef: HTMLElement | null): IconPosition | null => {
  if (!containerRef) {
    // Fallback: single column
    return {
      x: DESKTOP_PADDING_X,
      y: index * GRID_STEP + DESKTOP_PADDING_Y,
    };
  }
  
  const { cols, rows } = getGridDimensions(containerRef);
  
  // Calculate which column and row this icon should be in
  // Icons fill vertically first, then wrap to next column
  const col = Math.floor(index / rows); // Which column (0-based)
  const row = index % rows; // Which row in that column (0-based)
  
  // Check if column is within bounds
  if (col >= cols) {
    return null; // No more columns available
  }
  
  const position: IconPosition = {
    x: col * GRID_STEP + DESKTOP_PADDING_X,
    y: row * GRID_STEP + DESKTOP_PADDING_Y,
  };
  
  // Check if this position is within bounds
  if (isPositionValid(position, containerRef)) {
    return position;
  }
  
  // Position would be off-screen
  return null;
};

// Load positions from localStorage
const loadIconPositions = (): Record<string, IconPosition> => {
  try {
    const saved = localStorage.getItem("desktopIconPositions");
    if (saved) {
      return JSON.parse(saved);
    }
  } catch {
    // Failed to load icon positions
  }
  return {};
};

// Save positions to localStorage
const saveIconPositions = (positions: Record<string, IconPosition>) => {
  try {
    localStorage.setItem("desktopIconPositions", JSON.stringify(positions));
  } catch {
    // Failed to save icon positions
  }
};

// Check if a position is occupied by another icon
const isPositionOccupied = (
  position: IconPosition,
  iconName: string,
  allPositions: Record<string, IconPosition>
): boolean => {
  return Object.entries(allPositions).some(
    ([name, pos]) =>
      name !== iconName && pos.x === position.x && pos.y === position.y
  );
};

// Calculate grid dimensions based on container size
// Returns how many columns and rows can fit
const getGridDimensions = (containerRef: HTMLElement | null): { cols: number; rows: number } => {
  if (!containerRef) return { cols: 1, rows: 100 }; // Fallback
  const rect = containerRef.getBoundingClientRect();
  const availableWidth = rect.width - DESKTOP_PADDING_X * 2;
  const availableHeight = rect.height - DESKTOP_PADDING_Y * 2;
  
  // Calculate how many columns can fit horizontally
  const cols = Math.max(1, Math.floor(availableWidth / GRID_STEP));
  // Calculate how many rows can fit vertically
  const rows = Math.max(1, Math.floor(availableHeight / GRID_STEP));
  
  return { cols, rows };
};

// Calculate maximum number of icons that can fit on screen (total across all columns)
const getMaxIconsThatFit = (containerRef: HTMLElement | null): number => {
  const { cols, rows } = getGridDimensions(containerRef);
  return cols * rows;
};

// Find the next available position starting from a given index
const findNextAvailablePosition = (
  startIndex: number,
  iconName: string,
  allPositions: Record<string, IconPosition>,
  containerRef: HTMLElement | null,
  maxIcons: number = 1000
): IconPosition | null => {
  if (!containerRef) return null;
  
  // Calculate maximum icons that can fit
  const maxFit = getMaxIconsThatFit(containerRef);
  
  // Don't try to position icons beyond what can fit
  if (startIndex >= maxFit) {
    return null;
  }
  
  let slotIndex = startIndex;
  let candidate = getDefaultPosition(slotIndex, containerRef);
  let attempts = 0;
  const maxAttempts = Math.min(maxIcons, maxFit);

  while (
    candidate &&
    (isPositionOccupied(candidate, iconName, allPositions) || !isPositionValid(candidate, containerRef)) &&
    attempts < maxAttempts &&
    slotIndex < maxFit
  ) {
    slotIndex += 1;
    if (slotIndex >= maxFit) {
      return null; // No more space
    }
    candidate = getDefaultPosition(slotIndex, containerRef);
    attempts += 1;
  }

  // Final validation
  if (candidate && isPositionValid(candidate, containerRef)) {
    return candidate;
  }
  
  return null;
};

type MainScreenProps = {
  onRestart?: () => void;
  onLogoff?: () => void;
  onShutdown?: () => void;
  isVisible?: boolean;
  onToggleCRT?: () => void;
  isCRTEffectsEnabled?: boolean;
};

function MainScreen({
  onRestart,
  onLogoff,
  onShutdown,
  isVisible = false,
  onToggleCRT,
  isCRTEffectsEnabled = true,
}: MainScreenProps = {}) {
  const {
    windows,
    openWindow,
    focusWindow,
    restoreWindow,
    minimizeWindow,
    maximizeWindow,
    closeWindow,
    closeAllWindows,
    blurAllWindows,
    getActiveWindow,
  } = useWindows();
  const [isStartMenuOpen, setIsStartMenuOpen] = useState(false);
  const [isRecentlyUsedOpen, setIsRecentlyUsedOpen] = useState(false);
  const [isAllProgramsOpen, setIsAllProgramsOpen] = useState(false);
  const [isGamesOpen, setIsGamesOpen] = useState(false);
  const [isAccessoriesOpen, setIsAccessoriesOpen] = useState(false);
  const [isVolumeMenuOpen, setIsVolumeMenuOpen] = useState(false);
  const [volumeLevel, setVolumeLevel] = useState(60);
  const [volumeMenuPosition, setVolumeMenuPosition] = useState<{
    left: number;
    top: number;
  }>({ left: 0, top: 0 });
  const [selectedDesktopIcon, setSelectedDesktopIcon] = useState<string | null>(
    null
  );
  const [selectedIcons, setSelectedIcons] = useState<Set<string>>(new Set());
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionBox, setSelectionBox] = useState<{
    startX: number;
    startY: number;
    endX: number;
    endY: number;
  } | null>(null);
  const [gridDimensions, setGridDimensions] = useState({ cols: 1, rows: 100 }); // Default grid dimensions
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFullscreenTooltipVisible, setIsFullscreenTooltipVisible] =
    useState(false);
  const [fullscreenTooltipPosition, setFullscreenTooltipPosition] = useState({
    top: 0,
    left: 0,
  });
  const [isVolumeTooltipVisible, setIsVolumeTooltipVisible] = useState(false);
  const [volumeTooltipPosition, setVolumeTooltipPosition] = useState({
    top: 0,
    left: 0,
  });
  const [isCRTTooltipVisible, setIsCRTTooltipVisible] = useState(false);
  const [crtTooltipPosition, setCrtTooltipPosition] = useState({
    top: 0,
    left: 0,
  });
  const [recentlyUsedMenuPosition, setRecentlyUsedMenuPosition] = useState({
    left: 0,
    top: 0,
  });
  const [recentlyUsedPrograms, setRecentlyUsedPrograms] = useState<string[]>(
    []
  );
  const [allProgramsMenuPosition, setAllProgramsMenuPosition] = useState({
    left: 0,
    top: 0,
  });
  const [gamesMenuPosition, setGamesMenuPosition] = useState({
    left: 0,
    top: 0,
  });
  const [accessoriesMenuPosition, setAccessoriesMenuPosition] = useState({
    left: 0,
    top: 0,
  });

  const handleCRTIconClick = () => {
    if (!onToggleCRT) return;
    onToggleCRT();
  };

  const handleCRTIconKeyDown = (e: KeyboardEvent<HTMLImageElement>) => {
    if (!onToggleCRT) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggleCRT();
    }
  };

  // Program info mapping for recently used menu
  const programInfo: Record<string, { name: string; icon: string }> = {
    paint: { name: "Paint", icon: "./assets/gui/start-menu/paint.webp" },
    notepad: { name: "Notepad", icon: "./assets/gui/icons/Notepad.png" },
    cmd: { name: "Command Prompt", icon: "./assets/gui/start-menu/cmd.webp" },
    pinball: {
      name: "Pinball",
      icon: "./assets/gui/space-cadet/desktop-icon.png",
    },
    minesweeper: {
      name: "Minesweeper",
      icon: "./assets/gui/minesweaper/Minesweeper.png",
    },
    mediaPlayer: {
      name: "Windows Media Player",
      icon: "./assets/gui/start-menu/mediaPlayer.webp",
    },
    wmp: {
      name: "Windows Media Player",
      icon: "./assets/gui/start-menu/mediaPlayer.webp",
    },
    mediaplayer: {
      name: "Windows Media Player",
      icon: "./assets/gui/start-menu/mediaPlayer.webp",
    },
    messenger: {
      name: "Shamlan's Messenger",
      icon: "./assets/gui/msn/messenger.png",
    },
    about: {
      name: "Shamlan's Messenger",
      icon: "./assets/gui/msn/messenger.png",
    },
  };

  // Shutdown/Logoff modal state
  const [shutdownModal, setShutdownModal] = useState<{
    isOpen: boolean;
    type: "shutdown" | "logoff";
  }>({
    isOpen: false,
    type: "shutdown",
  });

  // Desktop icons from Sanity (reactive)
  const [desktopIconsData, setDesktopIconsData] = useState(() =>
    getDesktopIcons()
  );

  // Social links from Sanity (reactive)
  const [socialLinks, setSocialLinks] = useState(() => getSocialLinksConfig());

  const backgroundStyle: CSSProperties | undefined = socialLinks?.backgroundImageUrl
    ? {
        backgroundImage: `url(${socialLinks.backgroundImageUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : undefined;

  // Initialize Sanity config and refresh icons
  useEffect(() => {
    initializeDesktopConfig()
      .then(() => {
        setDesktopIconsData(getDesktopIcons());
      })
      .catch(() => {
        // console.error("Failed to load desktop config from Sanity:", error);
      });

    initializeSocialLinksConfig()
      .then(() => {
        setSocialLinks(getSocialLinksConfig());
      })
      .catch(() => {
        // console.error("Failed to load social links config from Sanity:", error);
      });
  }, []);

  // Initialize icon positions from localStorage or defaults
  const [iconPositions, setIconPositions] = useState<
    Record<string, IconPosition>
  >(() => {
    const saved = loadIconPositions();
    const positions: Record<string, IconPosition> = {};
    const initialIcons = getDesktopIcons();

    initialIcons.forEach((icon, index) => {
      // If we have a saved position, always use it
      const savedPos = saved[icon.name];
      if (savedPos) {
        positions[icon.name] = savedPos;
        return;
      }

      // Otherwise, find a valid position that fits on screen
      // Use single column vertical stacking (Windows XP behavior)
      // Note: containerRef might not be available during initial state, so we'll validate later
      const fallbackPos = {
        x: DESKTOP_PADDING_X,
        y: index * GRID_STEP + DESKTOP_PADDING_Y,
      };
      positions[icon.name] = fallbackPos;
    });

    return positions;
  });

  // Update icon positions when desktop icons change (e.g., from Sanity)
  useEffect(() => {
    // Check if update is needed before calling setState
    const currentIconNames = new Set(desktopIconsData.map((icon) => icon.name));
    const currentPositionNames = new Set(Object.keys(iconPositions));

    // Check if there are new icons that need positions
    const hasNewIcons = desktopIconsData.some(
      (icon) => !iconPositions[icon.name]
    );
    // Check if there are removed icons
    const hasRemovedIcons = Array.from(currentPositionNames).some(
      (name) => !currentIconNames.has(name)
    );

    // Only update if there are actual changes
    if (!hasNewIcons && !hasRemovedIcons) {
      return;
    }

    // Defer state update to avoid synchronous setState in effect

    // Defer state update to avoid synchronous setState in effect
    const updateTimer = setTimeout(() => {
      setIconPositions((prevPositions) => {
        const saved = loadIconPositions();
        const newPositions: Record<string, IconPosition> = { ...prevPositions };

        // Remove positions for icons that no longer exist
        Object.keys(newPositions).forEach((iconName) => {
          if (!currentIconNames.has(iconName)) {
            delete newPositions[iconName];
          }
        });

        // First pass: assign saved positions
        desktopIconsData.forEach((icon) => {
          // If icon already has a position, keep it
          if (newPositions[icon.name]) {
            return;
          }

          // Check saved positions first
          const savedPos = saved[icon.name];
          if (savedPos) {
            newPositions[icon.name] = savedPos;
          }
        });

        // Second pass: find positions for icons without saved positions
        // Process icons one at a time and assign immediately to avoid collisions
        // Only assign positions to icons that can fit on screen
        if (desktopIconsRef.current) {
          const maxFit = getMaxIconsThatFit(desktopIconsRef.current);
          
          desktopIconsData.forEach((icon, index) => {
            // If icon already has a position (from saved or previous pass), validate it
            if (newPositions[icon.name]) {
              const existingPos = newPositions[icon.name];
              // If existing position is invalid, remove it so we can find a new one
              if (!isPositionValid(existingPos, desktopIconsRef.current)) {
                delete newPositions[icon.name];
              } else {
                return; // Position is valid, keep it
              }
            }
            
            // Skip icons that are beyond what can fit
            if (index >= maxFit) {
              return; // Don't assign position - icon won't be rendered
            }

            // Find the next available position, checking against ALL currently assigned positions
            const candidate = findNextAvailablePosition(
              index,
              icon.name,
              newPositions,
              desktopIconsRef.current,
              maxFit
            );
            
            if (candidate && isPositionValid(candidate, desktopIconsRef.current)) {
              newPositions[icon.name] = candidate;
            }
            // If no valid position found, don't assign one - icon won't be rendered
          });
        }

        return newPositions;
      });
    }, 0);

    return () => clearTimeout(updateTimer);
  }, [desktopIconsData, iconPositions]);

  const [draggingIcon, setDraggingIcon] = useState<string | null>(null);
  const [originalDragPosition, setOriginalDragPosition] =
    useState<IconPosition | null>(null);
  const [originalDragPositions, setOriginalDragPositions] = useState<
    Record<string, IconPosition>
  >({});
  const [contextMenu, setContextMenu] = useState<DesktopContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    type: "desktop",
    targetIcon: null,
  });
  const [taskbarContextMenu, setTaskbarContextMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
    windowId: string | null;
  }>({
    visible: false,
    x: 0,
    y: 0,
    windowId: null,
  });
  const [isDesktopRefreshing, setIsDesktopRefreshing] = useState(false);
  const desktopRefreshTimer = useRef<number | null>(null);

  const recentlyUsedTriggerRef = useRef<HTMLLIElement | null>(null);
  const allProgramsTriggerRef = useRef<HTMLDivElement | null>(null);
  const recentlyUsedMenuRef = useRef<HTMLDivElement | null>(null);
  const allProgramsMenuRef = useRef<HTMLDivElement | null>(null);
  const gamesTriggerRef = useRef<HTMLLIElement | null>(null);
  const gamesMenuRef = useRef<HTMLDivElement | null>(null);
  const accessoriesTriggerRef = useRef<HTMLLIElement | null>(null);
  const accessoriesMenuRef = useRef<HTMLDivElement | null>(null);
  const startMenuRef = useRef<HTMLDivElement | null>(null);
  const startButtonRef = useRef<HTMLButtonElement | null>(null);
  const desktopIconsRef = useRef<HTMLDivElement | null>(null);
  const mainScreenRef = useRef<HTMLElement | null>(null);
  const fullscreenIconRef = useRef<HTMLImageElement | null>(null);
  const volumeIconRef = useRef<HTMLImageElement | null>(null);
  const crtIconRef = useRef<HTMLImageElement | null>(null);
  const volumeMenuRef = useRef<HTMLDivElement | null>(null);
  const isSelectingRef = useRef(false);
  const taskbarProgramsRef = useRef<HTMLDivElement | null>(null);
  const [taskbarIconOnly, setTaskbarIconOnly] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>("");
  const [showMSNNotification, setShowMSNNotification] = useState(false);
  const notificationShownRef = useRef(false);
  const desktopIconStyle: CSSProperties = {
    "--icon-scale": 1,
  } as CSSProperties;

  // Track double-tap state for touch devices
  const lastTapRef = useRef<
    Record<string, { time: number; x: number; y: number }>
  >({});
  const DOUBLE_TAP_DELAY = 300; // ms
  const DOUBLE_TAP_DISTANCE = 50; // pixels

  // Create refs for each icon using useMemo to avoid accessing refs during render
  const iconRefs = useMemo(() => {
    const refs: Record<string, RefObject<HTMLDivElement>> = {};
    desktopIconsData.forEach((icon) => {
      // Create a proper ref object - RefObject allows current to be null
      const refObj = {
        current: null as HTMLDivElement | null,
      } as RefObject<HTMLDivElement>;
      refs[icon.name] = refObj;
    });
    return refs;
  }, [desktopIconsData]);

  const closeContextMenu = () => {
    setContextMenu((prev) =>
      prev.visible ? { ...prev, visible: false, targetIcon: null } : prev
    );
  };

  const openContextMenu = (
    event: ReactMouseEvent<HTMLElement>,
    type: DesktopContextMenuState["type"],
    targetIcon?: string
  ) => {
    event.preventDefault();
    event.stopPropagation();
    const approxDimensions = {
      width: 190,
      height: type === "icon" ? 190 : 160,
    };
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const nextX = Math.min(
      event.clientX,
      viewportWidth - approxDimensions.width
    );
    const nextY = Math.min(
      event.clientY,
      viewportHeight - approxDimensions.height
    );
    setContextMenu({
      visible: true,
      x: Math.max(0, nextX),
      y: Math.max(0, nextY),
      type,
      targetIcon: targetIcon ?? null,
    });
  };

  const playNavigationSound = (soundFile?: string) => {
    const audio = new Audio(soundFile || "/assets/sounds/navigation-start.mp3");
    audio.play().catch(() => {
      // console.error("Failed to play navigation sound:", error);
    });
  };

  const toggleStartMenu = () => {
    setIsStartMenuOpen((prev) => {
      const next = !prev;
      if (next) {
        // Play sound when opening start menu
        playNavigationSound();
      }
      if (!next) {
        setIsRecentlyUsedOpen(false);
        setIsAllProgramsOpen(false);
      }
      return next;
    });
  };

  const handleFooterButtonClick = (action: "log-off" | "shut-down") => {
    setIsStartMenuOpen(false);
    if (action === "log-off") {
      setShutdownModal({ isOpen: true, type: "logoff" });
    } else {
      setShutdownModal({ isOpen: true, type: "shutdown" });
    }
  };

  const handleModalClose = () => {
    setShutdownModal({ isOpen: false, type: "shutdown" });
  };

  // Wrapper functions to close all windows before shutdown/restart/logoff
  const handleRestartWithClose = () => {
    closeAllWindows();
    onRestart?.();
  };

  const handleShutdownWithClose = () => {
    closeAllWindows();
    onShutdown?.();
  };

  const handleLogoffWithClose = () => {
    closeAllWindows();
    onLogoff?.();
  };

  const updateRecentlyUsedMenuPosition = () => {
    const trigger = recentlyUsedTriggerRef.current;
    const menu = recentlyUsedMenuRef.current;
    if (!trigger || !menu) return;
    const rect = trigger.getBoundingClientRect();
    const menuWidth = menu.offsetWidth || 180;
    const menuHeight = menu.offsetHeight ?? 0;
    const viewportWidth = window.innerWidth;

    // Calculate position to the right
    let left = rect.right + window.scrollX;
    // If menu would go off-screen, position it to the left instead
    if (left + menuWidth > viewportWidth) {
      left = rect.left + window.scrollX - menuWidth;
    }
    // Ensure menu doesn't go off the left edge
    left = Math.max(0, left);

    setRecentlyUsedMenuPosition({
      left,
      top: rect.bottom + window.scrollY - menuHeight,
    });
  };

  const updateAllProgramsMenuPosition = () => {
    const trigger = allProgramsTriggerRef.current;
    const menu = allProgramsMenuRef.current;
    if (!trigger || !menu) return;
    const rect = trigger.getBoundingClientRect();
    const menuWidth = menu.offsetWidth || 180;
    const menuHeight = menu.offsetHeight ?? 0;
    const viewportWidth = window.innerWidth;

    // Calculate position to the right
    let left = rect.right + window.scrollX;
    // If menu would go off-screen, position it to the left instead
    if (left + menuWidth > viewportWidth) {
      left = rect.left + window.scrollX - menuWidth;
    }
    // Ensure menu doesn't go off the left edge
    left = Math.max(0, left);

    setAllProgramsMenuPosition({
      left,
      top: rect.bottom + window.scrollY - menuHeight,
    });
  };

  const updateGamesMenuPosition = () => {
    const trigger = gamesTriggerRef.current;
    const menu = gamesMenuRef.current;
    if (!trigger || !menu) return;
    const rect = trigger.getBoundingClientRect();
    const menuWidth = menu.offsetWidth || 180;
    const menuHeight = menu.offsetHeight ?? 0;
    const viewportWidth = window.innerWidth;

    // Calculate position to the right
    let left = rect.right + window.scrollX;
    // If menu would go off-screen, position it to the left instead
    if (left + menuWidth > viewportWidth) {
      left = rect.left + window.scrollX - menuWidth;
    }
    // Ensure menu doesn't go off the left edge
    left = Math.max(0, left);

    setGamesMenuPosition({
      left,
      top: rect.bottom + window.scrollY - menuHeight,
    });
  };

  const updateAccessoriesMenuPosition = () => {
    const trigger = accessoriesTriggerRef.current;
    const menu = accessoriesMenuRef.current;
    if (!trigger || !menu) return;
    const rect = trigger.getBoundingClientRect();
    const menuWidth = menu.offsetWidth || 180;
    const menuHeight = menu.offsetHeight ?? 0;
    const viewportWidth = window.innerWidth;

    // Calculate position to the right
    let left = rect.right + window.scrollX;
    // If menu would go off-screen, position it to the left instead
    if (left + menuWidth > viewportWidth) {
      left = rect.left + window.scrollX - menuWidth;
    }
    // Ensure menu doesn't go off the left edge
    left = Math.max(0, left);

    setAccessoriesMenuPosition({
      left,
      top: rect.bottom + window.scrollY - menuHeight,
    });
  };

  const handleRecentlyUsedEnter = () => {
    setIsRecentlyUsedOpen(true);
  };

  const handleRecentlyUsedLeave = () => {
    setIsRecentlyUsedOpen(false);
  };

  const handleAllProgramsEnter = () => {
    setIsAllProgramsOpen(true);
  };

  const handleAllProgramsLeave = (event?: ReactMouseEvent<HTMLElement>) => {
    // When moving from All Programs into the Games or Accessories submenu, keep both open
    if (event) {
      const nextTarget = event.relatedTarget as HTMLElement | null;
      if (
        nextTarget &&
        (nextTarget.closest(".games-menu") ||
          nextTarget.closest(".accessories-menu"))
      ) {
        return;
      }
    }
    setIsAllProgramsOpen(false);
    setIsGamesOpen(false);
    setIsAccessoriesOpen(false);
  };

  const handleGamesEnter = () => {
    setIsGamesOpen(true);
  };

  const handleGamesLeave = () => {
    setIsGamesOpen(false);
  };

  const handleAccessoriesEnter = () => {
    setIsAccessoriesOpen(true);
  };

  const handleAccessoriesLeave = () => {
    setIsAccessoriesOpen(false);
  };

  const handleDesktopIconActivate = (
    iconName: string,
    event?: ReactMouseEvent
  ) => {
    // Only select if not dragging
    if (!draggingIcon || draggingIcon !== iconName) {
      // Handle multi-select with Ctrl/Cmd key
      if (event && (event.ctrlKey || event.metaKey)) {
        setSelectedIcons((prev) => {
          const newSet = new Set(prev);
          if (newSet.has(iconName)) {
            newSet.delete(iconName);
            if (newSet.size === 0) {
              setSelectedDesktopIcon(null);
            } else {
              setSelectedDesktopIcon(Array.from(newSet)[0]);
            }
          } else {
            newSet.add(iconName);
            setSelectedDesktopIcon(iconName);
          }
          return newSet;
        });
      } else {
        // Single select
        setSelectedDesktopIcon(iconName);
        setSelectedIcons(new Set([iconName]));
      }
    }
  };

  // Helper function to track recently used programs
  const trackRecentlyUsed = (programName: string) => {
    // Normalize program names for consistent tracking
    const normalizedProgramName =
      programName === "wmp" || programName === "mediaplayer"
        ? "mediaPlayer"
        : programName === "about"
          ? "messenger"
          : programName;

    if (programInfo[normalizedProgramName]) {
      setRecentlyUsedPrograms((prev) => {
        // Remove the program if it already exists
        const filtered = prev.filter((p) => p !== normalizedProgramName);
        // Add it to the front
        const updated = [normalizedProgramName, ...filtered];
        // Limit to 6 most recent
        return updated.slice(0, 6);
      });
    }
  };

  const handleOpenProgram = (
    programName: string,
    options?: { initialPath?: string }
  ) => {
    // Close start menu and any submenus when launching a program
    setIsStartMenuOpen(false);
    setIsRecentlyUsedOpen(false);
    setIsAllProgramsOpen(false);
    setIsGamesOpen(false);
    setIsAccessoriesOpen(false);

    // Check if screen width is less than 450px - force maximized on small screens
    const isSmallScreen = window.innerWidth < 450;

    const icon = desktopIconsData.find((i) => i.name === programName);

    // Handle desktop files
    if (icon && icon.isFile && icon.fileData) {
      const fileData = icon.fileData;

      if (fileData.type === "text") {
        // Open text file in Notepad
        trackRecentlyUsed("notepad");
        const payload: NotepadPayload = {
          fileName: fileData.name,
          content: fileData.content || "",
          filePath: fileData.path,
        };
        openWindow({
          program: "notepad",
          title: `${fileData.name} - Notepad`,
          icon: fileData.icon || "./assets/gui/icons/Generic Text Document.png",
          width: 640,
          height: 520,
          x: 100 + windows.length * 30,
          y: 50 + windows.length * 30,
          minimized: false,
          maximized: isSmallScreen,
          payload,
        });
        return;
      } else if (fileData.type === "audio" || fileData.type === "video") {
        // Open audio/video in Windows Media Player
        trackRecentlyUsed("wmp");
        // fileUrl from Sanity always has the correct extension (it's the uploaded file's CDN URL)
        // Users don't need to specify extensions in the name field
        const fileSrc = fileData.fileUrl || fileData.path;
        
        // Since this is a desktop icon, only show files visible on desktop (not files from folders)
        // Use getDesktopConfig to get all desktop files and filter to media
        const desktopConfig = getDesktopConfig();
        // Get all files visible on desktop
        const desktopFiles = desktopConfig.files || [];
        // Filter to only media files (audio/video) that are on desktop
        const desktopMediaFiles = desktopFiles
          .filter(file => file.type === 'audio' || file.type === 'video')
          .map(file => ({
            name: file.name,
            // fileUrl from Sanity always has the correct extension
            src: file.fileUrl || file.path,
            type: file.type === 'audio' ? 'audio' as const : 'video' as const,
            coverArt: undefined, // Could be enhanced later
          }));
        
        // Find the index of the opened file in the desktop playlist
        // Try multiple matching strategies in case fileUrl/path differ
        const startIndex = desktopMediaFiles.findIndex(
          (mediaFile) => {
            const nameMatch = mediaFile.name === fileData.name;
            const srcMatch = mediaFile.src === fileSrc || mediaFile.src === fileData.fileUrl || mediaFile.src === fileData.path;
            const fileDataSrcMatch = fileSrc === mediaFile.src || fileData.fileUrl === mediaFile.src || fileData.path === mediaFile.src;
            return nameMatch || srcMatch || fileDataSrcMatch;
          }
        );
        
        openWindow({
          program: "wmp",
          title: `${fileData.name} - Windows Media Player`,
          icon: "./assets/gui/start-menu/mediaPlayer.webp",
          width: 640,
          height: 500,
          x: 100 + windows.length * 30,
          y: 50 + windows.length * 30,
          minimized: false,
          maximized: isSmallScreen,
          payload: {
            playlist: desktopMediaFiles,
            startIndex: startIndex >= 0 ? startIndex : 0,
          },
        });
        return;
      } else if (fileData.type === "image") {
        // Open image in Image Viewer
        // fileUrl from Sanity always has the correct extension (it's the uploaded file's CDN URL)
        // Users don't need to specify extensions in the name field
        const imageSrc = fileData.fileUrl || fileData.imageSrc || fileData.path;
        const filePath = fileData.fileUrl || fileData.path;
        openWindow({
          program: "imageviewer",
          title: `${fileData.name} - Windows Picture and Fax Viewer`,
          icon: fileData.icon || "./assets/gui/icons/JPG.png",
          width: 720,
          height: 540,
          x: 100 + windows.length * 30,
          y: 50 + windows.length * 30,
          minimized: false,
          maximized: isSmallScreen,
          payload: {
            images: [
              {
                name: fileData.name,
                src: imageSrc,
                filePath: filePath,
              },
            ],
            currentIndex: 0,
          },
        });
        return;
      } else if (
        fileData.type === "pdf" ||
        fileData.name?.toLowerCase().endsWith(".pdf")
      ) {
        // fileUrl from Sanity always has the correct extension (it's the uploaded file's CDN URL)
        // Users don't need to specify extensions in the name field
        const pdfPath = fileData.fileUrl || fileData.path;
        if (!pdfPath) return;

        const pdfPayload: PDFReaderPayload = {
          pdfPath,
          fileName: fileData.name,
        };

        openWindow({
          program: "pdfreader",
          title: `${fileData.name} - PDF Reader`,
          icon: fileData.icon || "./assets/gui/icons/pdf-file.webp",
          width: 800,
          height: 600,
          x: 100 + windows.length * 30,
          y: 50 + windows.length * 30,
          minimized: false,
          maximized: isSmallScreen,
          payload: pdfPayload,
        });
        return;
      }
    }

    const existingWindow = windows.find((w) => w.program === programName);
    if (existingWindow) {
      if (existingWindow.minimized) {
        restoreWindow(existingWindow.id);
      }
      focusWindow(existingWindow.id);
      return;
    }

    // Default window config - will be overridden by specific program configs
    let windowConfig: Parameters<typeof openWindow>[0] = {
      program: programName,
      title: icon?.label || programName,
      icon: icon?.image || "./assets/gui/icons/Generic Document.png",
      width: 800,
      height: 600,
      x: 100 + windows.length * 30,
      y: 50 + windows.length * 30,
      minimized: false,
      maximized: isSmallScreen,
    };

    // If program is not in desktopIconsData, handle it separately
    if (
      !icon &&
      programName !== "cmd" &&
      programName !== "paint" &&
      programName !== "notepad" &&
      programName !== "wmp" &&
      programName !== "mediaplayer" &&
      programName !== "mediaPlayer" &&
      programName !== "about" &&
      programName !== "messenger"
    ) {
      return;
    }

    if (programName === "minesweeper") {
      // Calculate initial size for Beginner difficulty
      const cellSize = 16;
      const padding = 10;
      const topBarHeight = 20;
      const scoreBarHeight = 34;
      const scoreBarPadding = 5;
      const borderWidth = 6;
      const config = { rows: 9, columns: 9 }; // Beginner

      const minesweeperWidth = config.columns * cellSize + borderWidth + padding;
      const minesweeperHeight =
        topBarHeight +
        scoreBarHeight +
        scoreBarPadding +
        config.rows * cellSize +
        borderWidth +
        padding;

      // Center the Minesweeper window on screen (works on both desktop and mobile)
      const screenWidth = globalThis.window.innerWidth || 1920;
      const screenHeight = globalThis.window.innerHeight || 1080;
      const taskbarHeight = 30;
      const availableHeight = screenHeight - taskbarHeight;
      // Center horizontally and vertically, ensuring it stays within screen bounds
      const minesweeperX = Math.max(0, Math.min((screenWidth - minesweeperWidth) / 2, screenWidth - minesweeperWidth));
      const minesweeperY = Math.max(0, Math.min((availableHeight - minesweeperHeight) / 2, availableHeight - minesweeperHeight));

      windowConfig = {
        ...windowConfig,
        width: minesweeperWidth,
        height: minesweeperHeight,
        x: minesweeperX,
        y: minesweeperY,
        payload: { difficulty: "Beginner" },
      };
    } else if (programName === "pinball") {
      // Space Cadet Pinball (Emscripten build embedded via iframe)
      windowConfig = {
        ...windowConfig,
        // Outer window sized so inner content area is ~600x428
        width: 600,
        height: 458,
        iframeSrc: "/emscripten-apps/pinball/SpaceCadetPinball.html",
        statusBarText: "3D Pinball for Windows - Space Cadet",
      };
    } else if (programName === "paint") {
      // Paint application
      windowConfig = {
        ...windowConfig,
        width: 800,
        height: 600,
        title: "Untitled - Paint",
        icon: "./assets/gui/start-menu/paint.webp",
      };
    } else if (programName === "cmd") {
      // Command Prompt
      windowConfig = {
        ...windowConfig,
        width: 640,
        height: 400,
        title: "C:\\WINDOWS\\system32\\cmd.exe",
        icon: "./assets/gui/icons/Command Prompt.webp",
      };
    } else if (programName === "notepad") {
      // Notepad
      windowConfig = {
        ...windowConfig,
        width: 640,
        height: 520,
        title: "Untitled - Notepad",
        icon: "./assets/gui/icons/Notepad.png",
      };
    } else if (
      programName === "wmp" ||
      programName === "mediaplayer" ||
      programName === "mediaPlayer"
    ) {
      // Windows Media Player - show all media files from documents (including Sanity)
      // Don't pass empty playlist, let WMP load from Sanity directly
      windowConfig = {
        ...windowConfig,
        width: 640,
        height: 500,
        title: "Windows Media Player",
        icon: "./assets/gui/start-menu/mediaPlayer.webp",
        program: "wmp",
        // No payload - WMP will load all media files from Sanity on mount
      };
    } else if (programName === "about" || programName === "messenger") {
      // MSN Messenger (Shamlan's Messenger)
      // Default window size 640x600
      const MSN_MIN_WIDTH = 640;
      const MSN_MIN_HEIGHT = 600;
      windowConfig = {
        ...windowConfig,
        width: MSN_MIN_WIDTH,
        height: MSN_MIN_HEIGHT,
        title: "Shamlan's Messenger",
        icon: icon?.image || "./assets/gui/msn/messenger.png",
      };
      // Sound will be played in MSN component when window appears (after animation)
      // Set program to 'msn' for consistency
      windowConfig.program = 'msn'
    }

    if (programName === "projects") {
      windowConfig = {
        ...windowConfig,
        width: 860,
        height: 614,
        menuConfig: {
          items: [
            {
              label: "File",
              menuId: "file",
              options: [
                { label: "New Window", disabled: true },
                { label: "Save As...", disabled: true },
                { label: "", separator: true },
                { label: "Page Setup...", disabled: true },
                { label: "Print...", disabled: true },
                { label: "", separator: true },
                { label: "Exit", action: "exitProgram" },
              ],
            },
            {
              label: "View",
              menuId: "view",
              options: [
                { label: "Maximize", action: "maximizeWindow" },
                { label: "Minimize", action: "minimizeWindow" },
              ],
            },
            {
              label: "Tools",
              menuId: "tools",
              disabled: true,
            },
            {
              label: "Help",
              menuId: "help",
              disabled: true,
            },
          ],
        },
        toolbarConfig: {
          buttons: [
            {
              id: "home",
              label: "Home",
              icon: "./assets/gui/toolbar/home.webp",
              disabled: true,
            },
            {
              id: "previous",
              label: "Back",
              icon: "./assets/gui/toolbar/back.webp",
              disabled: true,
            },
            {
              id: "next",
              label: "Forward",
              icon: "./assets/gui/toolbar/forward.webp",
              disabled: true,
            },
            {
              id: "favorites",
              label: "Favorites",
              icon: "./assets/gui/toolbar/favorites.webp",
              disabled: true,
            },
            {
              id: "theme",
              label: "Light/Dark",
              icon: "./assets/gui/toolbar/views.webp",
              action: "theme:toggle",
            },
          ],
        },
        addressBarConfig: {
          icon: icon?.image || "",
          title: "https://www.myprojects.com",
          address: "https://www.myprojects.com",
        },
        statusBarText: "Select a project to view details",
      };
    } else if (programName === "mydocuments") {
      windowConfig = {
        ...windowConfig,
        width: 800,
        height: 600,
        title: "Shamlan's Documents",
        icon: icon?.image || "./assets/gui/desktop/My Documents.png",
        payload: options?.initialPath
          ? { initialPath: options.initialPath }
          : undefined,
      };
    } else if (programName === "resume") {
      windowConfig = {
        ...windowConfig,
        width: 706,
        height: 748,
        menuConfig: {
          items: [
            {
              label: "File",
              menuId: "file",
              options: [
                { label: "Save", action: "saveResume" },
                { label: "Print", disabled: true },
                { label: "", separator: true },
                { label: "Exit", action: "exitProgram" },
              ],
            },
            {
              label: "View",
              menuId: "view",
              options: [
                { label: "Maximize", action: "maximizeWindow" },
                { label: "Minimize", action: "minimizeWindow" },
              ],
            },
            {
              label: "Help",
              menuId: "help",
              disabled: true,
            },
          ],
        },
        toolbarConfig: {
          buttons: [
            {
              id: "zoom",
              label: "Zoom",
              icon: "./assets/gui/toolbar/search.webp",
              action: "toggleZoom",
            },
            {
              id: "save",
              label: "Save",
              icon: "./assets/gui/toolbar/save.webp",
              action: "saveResume",
            },
            {
              id: "print",
              label: "Print",
              icon: "./assets/gui/toolbar/print.webp",
              disabled: true,
            },
            {
              id: "email",
              label: "Contact Me",
              icon: "./assets/gui/desktop/contact.webp",
              action: "openContact",
            },
          ],
        },
        iframeSrc: "src/apps/resume/resume.html",
        statusBarText: "Click to zoom, then drag to view other areas",
      };
    }

    // Track recently used programs
    trackRecentlyUsed(programName);

    // Open the game window
    const gameWindowId = openWindow(windowConfig);

    // Check if this is a game opened from a touch screen
    const isTouchScreen = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const isGame = programName === "minesweeper" || programName === "pinball";
    
    if (isTouchScreen && isGame) {
      // Open information dialog that stays on top
      // Calculate dialog size similar to error dialog
      const dialogWidth = 360;
      const dialogHeight = 150; // Approximate height
      
      // Center the dialog on screen
      const screenWidth = window.innerWidth || 1920;
      const screenHeight = window.innerHeight || 1080;
      const dialogX = Math.max(0, (screenWidth - dialogWidth) / 2);
      const dialogY = Math.max(0, (screenHeight - dialogHeight) / 2);
      
      openWindow({
        program: "information-dialog",
        title: "Information",
        icon: "./assets/gui/taskbar/welcome.webp",
        width: dialogWidth,
        height: dialogHeight,
        x: dialogX,
        y: dialogY,
        minimized: false,
        maximized: false,
        alwaysOnTop: true, // Keep it on top
        hideFrame: true, // Hide the outer window frame, only show the inner dialog
        payload: {
          title: "Information",
          message: "This game is not optimized for touch screens. Please use a mouse or keyboard for the best experience.",
          gameWindowId: gameWindowId, // Store the game window ID to close it when OK is clicked
        },
      });
    }
  };

  const handleOpenProperties = (iconName: string) => {
    // Only allow properties for mycomputer icon
    if (iconName !== "mycomputer") return;

    // Check if screen width is less than 450px - force maximized on small screens
    const isSmallScreen = window.innerWidth < 450;

    const existingWindow = windows.find(
      (w) => w.program === "mycomputer-properties"
    );
    if (existingWindow) {
      if (existingWindow.minimized) {
        restoreWindow(existingWindow.id);
      }
      focusWindow(existingWindow.id);
      return;
    }

    const icon = desktopIconsData.find((i) => i.name === iconName);
    if (!icon) return;

    const windowConfig: Parameters<typeof openWindow>[0] = {
      program: "mycomputer-properties",
      title: "System Properties",
      icon: icon.image,
      width: 500,
      height: 550,
      x: 100 + windows.length * 30,
      y: 50 + windows.length * 30,
      minimized: false,
      maximized: isSmallScreen,
    };

    openWindow(windowConfig);
  };

  const handleTaskbarItemClick = (windowId: string) => {
    // Don't handle click if context menu is visible
    if (taskbarContextMenu.visible) {
      setTaskbarContextMenu({ visible: false, x: 0, y: 0, windowId: null });
      return;
    }

    const window = windows.find((w) => w.id === windowId);
    if (!window) return;

    // Check if this is the blocked game window
    const alwaysOnTopWindow = windows.find((w) => w.alwaysOnTop && !w.minimized);
    const informationDialogPayload = alwaysOnTopWindow?.payload as { gameWindowId?: string } | undefined;
    const blockedGameWindowId = informationDialogPayload?.gameWindowId;
    
    // Prevent focusing the blocked game window
    if (blockedGameWindowId === windowId) {
      // Re-focus the information dialog to ensure it stays on top
      if (alwaysOnTopWindow) {
        focusWindow(alwaysOnTopWindow.id);
      }
      return;
    }

    // Prevent minimizing always-on-top windows
    if (window.alwaysOnTop) {
      // Always-on-top windows can only be focused, not minimized
      focusWindow(windowId);
      return;
    }

    if (window.minimized) {
      restoreWindow(windowId);
      focusWindow(windowId);
    } else {
      const activeWindow = getActiveWindow();
      // If this window is the active window, minimize it
      // Otherwise, just focus it
      if (activeWindow?.id === windowId) {
        minimizeWindow(windowId);
      } else {
        focusWindow(windowId);
      }
    }
  };

  const handleTaskbarItemContextMenu = (
    event: ReactMouseEvent,
    windowId: string
  ) => {
    event.preventDefault();
    event.stopPropagation();

    const targetWindow = windows.find((w) => w.id === windowId);
    if (!targetWindow) return;

    const viewportWidth = globalThis.window.innerWidth;
    const viewportHeight = globalThis.window.innerHeight;
    const menuWidth = 150; // Approximate menu width
    const menuHeight = 120; // Approximate menu height

    let x = event.clientX;
    let y = event.clientY;

    // Ensure menu doesn't go off-screen
    if (x + menuWidth > viewportWidth) {
      x = viewportWidth - menuWidth;
    }
    if (y + menuHeight > viewportHeight) {
      y = viewportHeight - menuHeight;
    }

    setTaskbarContextMenu({
      visible: true,
      x: Math.max(0, x),
      y: Math.max(0, y),
      windowId,
    });
  };

  const handleTaskbarContextMenuSelect = (itemId: string) => {
    if (!taskbarContextMenu.windowId) return;

    const windowId = taskbarContextMenu.windowId;
    const window = windows.find((w) => w.id === windowId);
    if (!window) return;

    switch (itemId) {
      case "restore":
        if (window.minimized) {
          restoreWindow(windowId);
        } else if (window.maximized) {
          restoreWindow(windowId);
        }
        focusWindow(windowId);
        break;
      case "minimize":
        minimizeWindow(windowId);
        break;
      case "maximize":
        if (!window.maximized) {
          maximizeWindow(windowId);
        }
        focusWindow(windowId);
        break;
      case "close":
        closeWindow(windowId);
        break;
    }

    setTaskbarContextMenu({ visible: false, x: 0, y: 0, windowId: null });
  };

  const TASKBAR_CONTEXT_MENU_ITEMS: ContextMenuItem[] = [
    {
      id: "restore",
      label: "Restore",
      icon: "./assets/gui/icons/restore_classic.png",
    },
    {
      id: "minimize",
      label: "Minimize",
      icon: "./assets/gui/icons/minimize_classic.png",
    },
    {
      id: "maximize",
      label: "Maximize",
      icon: "./assets/gui/icons/maximize_classic.png",
    },
    { id: "separator", separator: true },
    {
      id: "close",
      label: "Close",
      icon: "./assets/gui/icons/close_classic.png",
    },
  ];

  const handleDesktopButtonClick = () => {
    // Minimize all open windows (show desktop)
    windows.forEach((window) => {
      if (!window.minimized) {
        minimizeWindow(window.id);
      }
    });
    // Also blur all windows and close start menu
    blurAllWindows();
    setIsStartMenuOpen(false);
    setIsRecentlyUsedOpen(false);
    setIsAllProgramsOpen(false);
    setIsAccessoriesOpen(false);
    setIsGamesOpen(false);
  };

  const handleDesktopIconKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    iconName: string
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleDesktopIconActivate(iconName);
    }
  };

  const handleDesktopIconTouchStart = (
    event: React.TouchEvent<HTMLDivElement>,
    iconName: string
  ) => {
    const touch = event.touches[0];
    if (!touch) return;

    // Capture event data synchronously
    const touchX = touch.clientX;
    const touchY = touch.clientY;

    // Defer Date.now() call to ensure it's not during render
    setTimeout(() => {
      const now = Date.now();
      const lastTap = lastTapRef.current[iconName];

      // Check if this is a double-tap
      if (lastTap) {
        const timeDiff = now - lastTap.time;
        const xDiff = Math.abs(touchX - lastTap.x);
        const yDiff = Math.abs(touchY - lastTap.y);
        const distance = Math.sqrt(xDiff * xDiff + yDiff * yDiff);

        if (timeDiff < DOUBLE_TAP_DELAY && distance < DOUBLE_TAP_DISTANCE) {
          // Double-tap detected - open the app
          event.preventDefault();
          event.stopPropagation();
          handleOpenProgram(iconName);
          // Reset to prevent triple-tap
          delete lastTapRef.current[iconName];
          return;
        }
      }

      // Store this tap for potential double-tap
      lastTapRef.current[iconName] = {
        time: now,
        x: touchX,
        y: touchY,
      };

      // Clear the stored tap after the delay to prevent false positives
      setTimeout(() => {
        if (lastTapRef.current[iconName]?.time === now) {
          delete lastTapRef.current[iconName];
        }
      }, DOUBLE_TAP_DELAY);
    }, 0);
  };

  const handleIconDragStart = (iconName: string) => {
    setDraggingIcon(iconName);

    // If this icon is not in the selected set, select only this one
    if (!selectedIcons.has(iconName)) {
      setSelectedDesktopIcon(iconName);
      setSelectedIcons(new Set([iconName]));
    }

    // Store original positions for all selected icons
    const iconsToMove = selectedIcons.has(iconName)
      ? Array.from(selectedIcons)
      : [iconName];
    const originalPositions: Record<string, IconPosition> = {};
    iconsToMove.forEach((name) => {
      const savedPos = iconPositions[name];
      if (savedPos) {
        originalPositions[name] = savedPos;
      } else {
        const defaultPos = getDefaultPosition(desktopIconsData.findIndex((i) => i.name === name), desktopIconsRef.current);
        originalPositions[name] = defaultPos || {
          x: DESKTOP_PADDING_X,
          y: DESKTOP_PADDING_Y,
        };
      }
    });
    setOriginalDragPositions(originalPositions);
    setOriginalDragPosition(originalPositions[iconName] || null);
  };

  const handleIconDrag = (iconName: string, data: DraggableData) => {
    if (!selectedIcons.has(iconName) || selectedIcons.size === 1) {
      // Single icon drag - no special handling needed
      return;
    }

    // Multi-icon drag: calculate offset from original position
    const originalPos = originalDragPositions[iconName];
    if (!originalPos) return;

    const deltaX = data.x - originalPos.x;
    const deltaY = data.y - originalPos.y;

    // Update positions for all selected icons based on their original positions
    // Allow them to go beyond boundaries - they'll snap back on release if invalid
    setIconPositions((prev) => {
      const newPositions = { ...prev };
      selectedIcons.forEach((name) => {
        if (name !== iconName) {
          const origPos = originalDragPositions[name];
          if (origPos) {
            const newX = origPos.x + deltaX;
            const newY = origPos.y + deltaY;
            // Allow beyond boundaries - validation happens on stop
            newPositions[name] = {
              x: newX,
              y: newY,
            };
          }
        }
      });
      return newPositions;
    });
  };

  const handleIconDragStop = (iconName: string, data: DraggableData) => {
    const snapped = snapToGrid(data.x, data.y);

    const originalPos = originalDragPositions[iconName];

    setIconPositions((prev) => {
      const newPositions = { ...prev };

      // If multiple icons are selected, calculate all desired positions first
      if (
        selectedIcons.has(iconName) &&
        selectedIcons.size > 1 &&
        originalPos
      ) {
        // Step 1: Build a map of which positions are occupied by non-selected icons
        const occupiedPositions = new Set<string>();
        Object.entries(prev).forEach(([otherName, otherPos]) => {
          if (!selectedIcons.has(otherName)) {
            occupiedPositions.add(`${otherPos.x},${otherPos.y}`);
          }
        });

        // Step 2: Calculate delta based on where dragged icon wants to go
        // But we'll validate later if it actually gets that position
        const desiredDeltaX = snapped.x - originalPos.x;
        const desiredDeltaY = snapped.y - originalPos.y;

        // Step 3: Calculate desired positions for ALL selected icons
        const desiredPositions: Record<string, IconPosition> = {};
        selectedIcons.forEach((name) => {
          const origPos = originalDragPositions[name];
          if (!origPos) return;
          
          if (name === iconName) {
            desiredPositions[name] = snapped; // Use desired snapped position
          } else {
            const newPos = {
              x: origPos.x + desiredDeltaX,
              y: origPos.y + desiredDeltaY,
            };
            desiredPositions[name] = snapToGrid(newPos.x, newPos.y);
          }
        });

        // Step 4: Build a map of position -> list of icons that want it
        const positionToIcons = new Map<string, string[]>();
        selectedIcons.forEach((name) => {
          const desiredPos = desiredPositions[name];
          if (!desiredPos) return;
          const key = `${desiredPos.x},${desiredPos.y}`;
          if (!positionToIcons.has(key)) {
            positionToIcons.set(key, []);
          }
          positionToIcons.get(key)!.push(name);
        });

        // Step 5: Resolve conflicts - assign positions with strict conflict prevention
        const finalAssignments: Record<string, IconPosition> = {};
        const usedPositions = new Set<string>();
        
        // First, process the dragged icon (has highest priority)
        const draggedDesiredPos = desiredPositions[iconName];
        if (draggedDesiredPos) {
          const draggedKey = `${draggedDesiredPos.x},${draggedDesiredPos.y}`;
          const isDraggedPosAvailable = 
            isPositionValid(draggedDesiredPos, desktopIconsRef.current) &&
            !occupiedPositions.has(draggedKey) &&
            !usedPositions.has(draggedKey);
          
          if (isDraggedPosAvailable) {
            finalAssignments[iconName] = draggedDesiredPos;
            usedPositions.add(draggedKey);
          } else {
            // Revert to original
            finalAssignments[iconName] = originalDragPosition || draggedDesiredPos;
          }
        }

        // Step 6: Process other selected icons, avoiding ALL conflicts
        selectedIcons.forEach((name) => {
          if (name === iconName) return; // Already processed
          
          const origPos = originalDragPositions[name];
          if (!origPos) {
            finalAssignments[name] = prev[name] || origPos;
            return;
          }
          
          const desiredPos = desiredPositions[name];
          if (!desiredPos) {
            finalAssignments[name] = origPos;
            return;
          }
          
          const positionKey = `${desiredPos.x},${desiredPos.y}`;
          
          // Check if this position is:
          // 1. Valid (within bounds)
          // 2. Not occupied by non-selected icons
          // 3. Not already assigned to another selected icon (including dragged icon)
          // 4. Not wanted by multiple icons (conflict within selected icons)
          const iconsWantingThisPos = positionToIcons.get(positionKey) || [];
          const hasConflictWithSelected = iconsWantingThisPos.length > 1; // Multiple icons want this position
          const isPositionTaken = usedPositions.has(positionKey);
          const isOccupiedByOther = occupiedPositions.has(positionKey);
          const isValidBounds = isPositionValid(desiredPos, desktopIconsRef.current);
          
          const canAssign = isValidBounds && 
                           !isOccupiedByOther && 
                           !isPositionTaken && 
                           !hasConflictWithSelected;
          
          if (canAssign) {
            finalAssignments[name] = desiredPos;
            usedPositions.add(positionKey);
          } else {
            // Revert to original position
            finalAssignments[name] = origPos;
          }
        });

        // Step 7: Apply all assignments
        Object.entries(finalAssignments).forEach(([name, pos]) => {
          newPositions[name] = pos;
        });
      } else {
        // Single icon drag - check if position is valid (within bounds and not occupied)
        const isPosValid = 
          isPositionValid(snapped, desktopIconsRef.current) &&
          !isPositionOccupied(snapped, iconName, prev);
        
        const finalPosition = isPosValid
          ? snapped
          : (originalDragPosition || snapped);
        newPositions[iconName] = finalPosition;
      }

      // Final safety check: ensure no two icons are in the same position
      // This catches any edge cases we might have missed
      const positionMap = new Map<string, string>();
      Object.entries(newPositions).forEach(([name, pos]) => {
        const key = `${pos.x},${pos.y}`;
        if (positionMap.has(key)) {
          // Conflict detected! Revert this icon to its original position
          const originalPos = originalDragPositions[name];
          if (originalPos) {
            newPositions[name] = originalPos;
          } else {
            // Fallback: use previous position
            newPositions[name] = prev[name] || pos;
          }
        } else {
          positionMap.set(key, name);
        }
      });

      saveIconPositions(newPositions);
      return newPositions;
    });

    setDraggingIcon(null);
    setOriginalDragPosition(null);
    setOriginalDragPositions({});
  };

  const refreshDesktopIcons = () => {
    if (isDesktopRefreshing) return;
    setIsDesktopRefreshing(true);
    setIconPositions((prev) => ({ ...prev }));
    if (desktopRefreshTimer.current) {
      window.clearTimeout(desktopRefreshTimer.current);
    }
    desktopRefreshTimer.current = window.setTimeout(() => {
      setIsDesktopRefreshing(false);
      desktopRefreshTimer.current = null;
    }, 50);
  };

  useEffect(() => {
    if (!contextMenu.visible) return;

    const handleClickOutsideMenu = (event: Event) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest(".desktop-context-menu")
      ) {
        return;
      }
      // Close menu when clicking anywhere outside
      closeContextMenu();
    };

    const handleEscapeKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        closeContextMenu();
      }
    };

    // Use capture phase to catch clicks before they bubble
    document.addEventListener("mousedown", handleClickOutsideMenu, true);
    window.addEventListener("scroll", handleClickOutsideMenu, {
      passive: true,
    });
    window.addEventListener("keydown", handleEscapeKey);

    return () => {
      document.removeEventListener("mousedown", handleClickOutsideMenu, true);
      window.removeEventListener("scroll", handleClickOutsideMenu);
      window.removeEventListener("keydown", handleEscapeKey);
    };
  }, [contextMenu.visible]);

  useEffect(() => {
    return () => {
      if (desktopRefreshTimer.current) {
        window.clearTimeout(desktopRefreshTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isRecentlyUsedOpen) {
      updateRecentlyUsedMenuPosition();
    }
  }, [isRecentlyUsedOpen]);

  useEffect(() => {
    if (isAllProgramsOpen) {
      updateAllProgramsMenuPosition();
    }
  }, [isAllProgramsOpen]);

  useEffect(() => {
    if (isGamesOpen) {
      updateGamesMenuPosition();
    }
  }, [isGamesOpen]);

  useEffect(() => {
    if (isAccessoriesOpen) {
      updateAccessoriesMenuPosition();
    }
  }, [isAccessoriesOpen]);

  // Handle mouse up globally to complete zone selection
  useEffect(() => {
    const handleGlobalMouseUp = (event: MouseEvent) => {
      if (isSelecting || isSelectingRef.current) {
        // Prevent click events from firing after selection
        event.preventDefault();
        event.stopPropagation();
        setIsSelecting(false);
        // Keep the ref true for a bit to prevent click handlers from clearing selection
        setTimeout(() => {
          isSelectingRef.current = false;
        }, 50);
        setSelectionBox(null);
      }
    };

    const handleGlobalTouchEnd = (event: TouchEvent) => {
      if (isSelecting || isSelectingRef.current) {
        // Prevent click events from firing after selection
        event.preventDefault();
        event.stopPropagation();
        setIsSelecting(false);
        // Keep the ref true for a bit to prevent click handlers from clearing selection
        setTimeout(() => {
          isSelectingRef.current = false;
        }, 50);
        setSelectionBox(null);
      }
    };

    const handleGlobalTouchCancel = (event: TouchEvent) => {
      if (isSelecting || isSelectingRef.current) {
        // Cancel selection if touch is cancelled (e.g., by system)
        event.preventDefault();
        event.stopPropagation();
        setIsSelecting(false);
        isSelectingRef.current = false;
        setSelectionBox(null);
      }
    };

    document.addEventListener("mouseup", handleGlobalMouseUp, true);
    document.addEventListener("touchend", handleGlobalTouchEnd, true);
    document.addEventListener("touchcancel", handleGlobalTouchCancel, true);
    return () => {
      document.removeEventListener("mouseup", handleGlobalMouseUp, true);
      document.removeEventListener("touchend", handleGlobalTouchEnd, true);
      document.removeEventListener("touchcancel", handleGlobalTouchCancel, true);
    };
  }, [isSelecting]);

  // Close start menu when clicking outside
  useEffect(() => {
    if (!isStartMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const targetEl = target as HTMLElement | null;

      const clickedInsideStartMenu =
        (startMenuRef.current && startMenuRef.current.contains(target)) ||
        (startButtonRef.current && startButtonRef.current.contains(target)) ||
        targetEl?.closest(".all-programs-menu") ||
        targetEl?.closest(".recently-used-menu") ||
        targetEl?.closest(".games-menu") ||
        targetEl?.closest(".accessories-menu");

      if (!clickedInsideStartMenu) {
        setIsStartMenuOpen(false);
        setIsRecentlyUsedOpen(false);
        setIsAllProgramsOpen(false);
        setIsGamesOpen(false);
        setIsAccessoriesOpen(false);
      }
    };

    // Use both mousedown (capture) and click events to catch all cases
    // Capture phase ensures we catch events before other handlers stop propagation
    const timeoutId = setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside, true);
      document.addEventListener("click", handleClickOutside, true);
    }, 10);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("mousedown", handleClickOutside, true);
      document.removeEventListener("click", handleClickOutside, true);
    };
  }, [isStartMenuOpen]);

  // Close volume menu when clicking outside
  useEffect(() => {
    if (!isVolumeMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;

      // Check if click is inside the volume menu or on the volume icon
      const menuElement = volumeMenuRef.current;
      const iconElement = volumeIconRef.current;

      if (!menuElement || !iconElement) return;

      const clickedMenu = menuElement.contains(target);
      const clickedIcon = iconElement.contains(target);

      // Close menu if click is outside both the menu and icon
      if (!clickedMenu && !clickedIcon) {
        setIsVolumeMenuOpen(false);
      }
    };

    // Use both mousedown (capture) and click events to catch all cases
    // Capture phase ensures we catch events before other handlers stop propagation
    const timeoutId = setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside, true);
      document.addEventListener("click", handleClickOutside, true);
    }, 10);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("mousedown", handleClickOutside, true);
      document.removeEventListener("click", handleClickOutside, true);
    };
  }, [isVolumeMenuOpen]);

  // Close taskbar context menu when clicking outside
  useEffect(() => {
    if (!taskbarContextMenu.visible) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const targetEl = target as HTMLElement | null;

      // Don't close if clicking on the context menu itself
      if (targetEl?.closest(".desktop-context-menu")) {
        return;
      }

      // Close the menu when clicking anywhere else
      setTaskbarContextMenu({ visible: false, x: 0, y: 0, windowId: null });
    };

    // Use capture phase to catch clicks before they bubble
    document.addEventListener("mousedown", handleClickOutside, true);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside, true);
  }, [taskbarContextMenu.visible]);

  // Handle taskbar item shrinking and icon-only mode
  useEffect(() => {
    const taskbarPrograms = taskbarProgramsRef.current;
    if (!taskbarPrograms) return;

    const checkTaskbarSpace = () => {
      const container = taskbarPrograms;
      const allItems = container.querySelectorAll<HTMLElement>(".taskbar-item");
      if (allItems.length === 0) {
        setTaskbarIconOnly(false);
        container.classList.remove("scrollable");
        return;
      }

      const containerWidth = container.clientWidth;
      const itemCount = allItems.length;

      // Account for desktop button if present (approximately 30px)
      const desktopButton =
        container.querySelector<HTMLElement>(".quick-access");
      const desktopButtonWidth = desktopButton?.offsetWidth || 0;
      const availableWidth = containerWidth - desktopButtonWidth;

      // Calculate minimum width needed for all items with text (100px min-width each)
      const minWidthWithText = itemCount * 100;
      // Calculate minimum width needed for all items as icons (36px each)
      const minWidthIconOnly = itemCount * 36;

      // If we can't fit items with text, but can fit as icons, switch to icon-only
      // If we can't even fit as icons, enable scrolling
      if (availableWidth < minWidthWithText) {
        if (availableWidth >= minWidthIconOnly) {
          setTaskbarIconOnly(true);
          container.classList.remove("scrollable");
        } else {
          setTaskbarIconOnly(true);
          container.classList.add("scrollable");
        }
      } else {
        setTaskbarIconOnly(false);
        container.classList.remove("scrollable");
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      // Use requestAnimationFrame to debounce and ensure DOM is updated
      requestAnimationFrame(() => {
        checkTaskbarSpace();
      });
    });

    resizeObserver.observe(taskbarPrograms);
    // Also observe window resize
    const handleResize = () => {
      requestAnimationFrame(() => {
        checkTaskbarSpace();
      });
    };
    window.addEventListener("resize", handleResize);

    // Initial check with a small delay to ensure DOM is ready
    const timeoutId = setTimeout(() => {
      checkTaskbarSpace();
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, [windows.length]);

  // Handle desktop icons container resize to ensure icons stay within bounds
  useEffect(() => {
    if (!desktopIconsRef.current) return;

    const validateAndRepositionIcons = () => {
      if (!desktopIconsRef.current) return;

      const rect = desktopIconsRef.current.getBoundingClientRect();
      
      // Update grid dimensions state
      const dimensions = getGridDimensions(desktopIconsRef.current);
      setGridDimensions(dimensions);
      
      const maxFit = getMaxIconsThatFit(desktopIconsRef.current);

      setIconPositions((prev) => {
        const newPositions: Record<string, IconPosition> = {};
        const usedPositions = new Set<string>();
        let hasChanges = false;

        // Process icons in order, only positioning those that can fit
        desktopIconsData.forEach((icon, index) => {
          // Skip icons that are beyond what can fit - remove their positions
          if (index >= maxFit) {
            if (prev[icon.name]) {
              hasChanges = true; // Remove position for icons that don't fit
            }
            return;
          }
          
          const savedPos = prev[icon.name];
          
          // Check if saved position is valid and within bounds
          if (savedPos) {
            const isValid = 
              savedPos.x >= DESKTOP_PADDING_X &&
              savedPos.y >= DESKTOP_PADDING_Y &&
              savedPos.x + GRID_CELL_SIZE <= rect.width &&
              savedPos.y + GRID_CELL_SIZE <= rect.height;
            
            if (isValid) {
              const posKey = `${savedPos.x},${savedPos.y}`;
              // Check if position is not occupied by another icon
              if (!usedPositions.has(posKey)) {
                newPositions[icon.name] = savedPos;
                usedPositions.add(posKey);
                return;
              }
            }
            // Position is invalid, will find new one below
            hasChanges = true;
          }
          
          // Position is invalid or occupied, find a new valid position
          const candidate = findNextAvailablePosition(
            index,
            icon.name,
            newPositions,
            desktopIconsRef.current,
            maxFit
          );
          
          if (candidate) {
            const isValid = 
              candidate.x >= DESKTOP_PADDING_X &&
              candidate.y >= DESKTOP_PADDING_Y &&
              candidate.x + GRID_CELL_SIZE <= rect.width &&
              candidate.y + GRID_CELL_SIZE <= rect.height;
            
            if (isValid) {
              newPositions[icon.name] = candidate;
              usedPositions.add(`${candidate.x},${candidate.y}`);
              if (!savedPos || savedPos.x !== candidate.x || savedPos.y !== candidate.y) {
                hasChanges = true;
              }
            } else {
              // Candidate is still invalid, use default grid position
              const defaultPos = getDefaultPosition(index, desktopIconsRef.current);
              if (defaultPos && isPositionValid(defaultPos, desktopIconsRef.current)) {
                newPositions[icon.name] = defaultPos;
                hasChanges = true;
              }
            }
          } else {
            // No candidate found, try default grid position
            const defaultPos = getDefaultPosition(index, desktopIconsRef.current);
            if (defaultPos && isPositionValid(defaultPos, desktopIconsRef.current)) {
              newPositions[icon.name] = defaultPos;
              hasChanges = true;
            }
          }
        });

        if (hasChanges) {
          saveIconPositions(newPositions);
        }
        return hasChanges ? newPositions : prev;
      });
    };

    const handleResize = () => {
      requestAnimationFrame(() => {
        validateAndRepositionIcons();
      });
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(desktopIconsRef.current);
    
    // Also observe window resize
    window.addEventListener("resize", handleResize);

    // Initial validation - run immediately and multiple times
    validateAndRepositionIcons(); // Run immediately
    
    const timeoutId1 = setTimeout(() => {
      validateAndRepositionIcons();
    }, 50);
    
    const timeoutId2 = setTimeout(() => {
      validateAndRepositionIcons();
    }, 150);
    
    const timeoutId3 = setTimeout(() => {
      validateAndRepositionIcons();
    }, 300);

    return () => {
      clearTimeout(timeoutId1);
      clearTimeout(timeoutId2);
      clearTimeout(timeoutId3);
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, [desktopIconsData]);

  // Update time dynamically based on user's locale
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      // Format time according to user's locale (12-hour format with AM/PM)
      const timeString = now.toLocaleTimeString(navigator.language || "en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
      setCurrentTime(timeString);
    };

    // Update immediately
    updateTime();

    // Update every minute
    const intervalId = setInterval(updateTime, 60000);

    return () => {
      clearInterval(intervalId);
    };
  }, []);

  // Function to open MSN window
  const openMSNWindow = () => {
    // Check if MSN window is already open
    const existingWindow = windows.find(
      (w) => (w.program === "msn" || w.program === "messenger" || w.program === "about") && !w.minimized
    );
    if (existingWindow) {
      // If minimized, restore it
      if (existingWindow.minimized) {
        restoreWindow(existingWindow.id);
      }
      focusWindow(existingWindow.id);
      return;
    }

    // Open new MSN window
    const screenWidth = globalThis.window.innerWidth || globalThis.window.screen?.width || 0;
    const isSmallScreen = screenWidth < 450;
    const MSN_MIN_WIDTH = 640;
    const MSN_MIN_HEIGHT = 600;
    const icon = desktopIconsData.find((icon) => icon.name === "about");
    const windowConfig: Parameters<typeof openWindow>[0] = {
      program: "msn",
      title: "Shamlan's Messenger",
      icon: icon?.image || "./assets/gui/msn/messenger.png",
      width: MSN_MIN_WIDTH,
      height: MSN_MIN_HEIGHT,
      x: 100 + windows.length * 30,
      y: 50 + windows.length * 30,
      minimized: false,
      maximized: isSmallScreen,
    };
    openWindow(windowConfig);
  };

  // Show MSN notification 5 seconds after desktop becomes visible
  // Only start timer when main screen is actually visible (not during login/welcome screens)
  // Only show once per session to prevent repeating when clicking/interacting
  useEffect(() => {
    if (!isVisible) {
      // Reset notification state when not visible, but don't reset the ref
      const resetTimer = setTimeout(() => {
        setShowMSNNotification(false);
      }, 0);
      return () => clearTimeout(resetTimer);
    }

    // If notifications have already been shown in this session, don't show again
    if (notificationShownRef.current) {
      return;
    }

    // Desktop is now visible, wait 5 seconds then show notification
    const NOTIFICATION_DELAY = 5000;
    const timer = setTimeout(() => {
      // Check again before showing (in case user interacted during delay)
      if (!notificationShownRef.current) {
        notificationShownRef.current = true;
        setShowMSNNotification(true);
      }
    }, NOTIFICATION_DELAY);

    return () => clearTimeout(timer);
  }, [isVisible]);

  // Deselect desktop icon and blur windows when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Don't clear selection if we just finished a zone selection
      if (isSelectingRef.current) {
        return;
      }

      const target = event.target as Node;

      // Check if clicking on a window
      const isWindow = (target as HTMLElement).closest?.(
        ".app-window, #windows-container"
      );

      // Deselect icons if clicking anywhere except on desktop icons
      if (
        (selectedDesktopIcon || selectedIcons.size > 0) &&
        desktopIconsRef.current &&
        !desktopIconsRef.current.contains(target)
      ) {
        setSelectedDesktopIcon(null);
        setSelectedIcons(new Set());
      }

      // Blur windows if clicking outside windows (but not on taskbar/start menu)
      if (!isWindow) {
        const isTaskbar = (target as HTMLElement).closest?.(
          ".taskbar, .startmenu"
        );
        if (!isTaskbar) {
          blurAllWindows();
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [selectedDesktopIcon, selectedIcons.size, blurAllWindows]);

  // Handle clicks on desktop background to deselect icons and blur windows
  const handleDesktopBackgroundClick = (event: React.MouseEvent) => {
    // Only deselect if clicking directly on the background, not on child elements
    if (event.target === event.currentTarget) {
      setSelectedDesktopIcon(null);
      setSelectedIcons(new Set());
      blurAllWindows();
    }
  };

  // Zone selection handlers
  const handleDesktopMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    // Only start selection if clicking on desktop background (not on icons or windows)
    const target = event.target as HTMLElement;

    // Don't start selection if clicking on taskbar, start menu, or windows
    if (
      target.closest(".taskbar") ||
      target.closest(".startmenu") ||
      target.closest(".app-window") ||
      target.closest("#windows-container")
    ) {
      return;
    }

    // Check if clicking on desktop background (not on an icon or icon content)
    const isIcon = target.closest(".desktop-icon");
    const isIconContent = target.closest(".desktop-icon-content");

    // Only start selection if clicking directly on the container or empty space
    if (!isIcon && !isIconContent && desktopIconsRef.current) {
      // Check if we're clicking on the container itself or empty space
      if (
        target === event.currentTarget ||
        target === desktopIconsRef.current ||
        target.classList.contains("desktop-icons")
      ) {
        // Prevent default to avoid triggering click handlers
        event.preventDefault();
        event.stopPropagation();
        // Start zone selection
        const rect = desktopIconsRef.current.getBoundingClientRect();
        const startX = event.clientX - rect.left;
        const startY = event.clientY - rect.top;
        setIsSelecting(true);
        isSelectingRef.current = true;
        setSelectionBox({ startX, startY, endX: startX, endY: startY });
        // Don't clear selection here - we'll update it as we drag
      }
    }
  };

  const handleDesktopMouseMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (isSelecting && selectionBox && desktopIconsRef.current) {
      const rect = desktopIconsRef.current.getBoundingClientRect();
      const endX = event.clientX - rect.left;
      const endY = event.clientY - rect.top;
      setSelectionBox((prev) => (prev ? { ...prev, endX, endY } : null));

      // Calculate selection box bounds
      const left = Math.min(selectionBox.startX, endX);
      const top = Math.min(selectionBox.startY, endY);
      const right = Math.max(selectionBox.startX, endX);
      const bottom = Math.max(selectionBox.startY, endY);

      // Check which icons intersect with the selection box
      const selected = new Set<string>();
      desktopIconsData.forEach((icon) => {
        const iconRef = iconRefs[icon.name].current;
        if (iconRef) {
          const iconRect = iconRef.getBoundingClientRect();
          const iconLeft = iconRect.left - rect.left;
          const iconTop = iconRect.top - rect.top;
          const iconRight = iconLeft + iconRect.width;
          const iconBottom = iconTop + iconRect.height;

          // Check if icon intersects with selection box
          if (
            iconLeft < right &&
            iconRight > left &&
            iconTop < bottom &&
            iconBottom > top
          ) {
            selected.add(icon.name);
          }
        }
      });

      // Update selection - this will persist after mouse up
      setSelectedIcons(selected);
      if (selected.size === 1) {
        setSelectedDesktopIcon(Array.from(selected)[0]);
      } else if (selected.size > 1) {
        setSelectedDesktopIcon(null); // Multiple selected, no single selection
      } else {
        setSelectedDesktopIcon(null);
      }
    }
  };

  // Touch event handlers for box selection
  const handleDesktopTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    // Only start selection if touching on desktop background (not on icons or windows)
    const target = event.target as HTMLElement;

    // Don't start selection if touching on taskbar, start menu, or windows
    if (
      target.closest(".taskbar") ||
      target.closest(".startmenu") ||
      target.closest(".app-window") ||
      target.closest("#windows-container")
    ) {
      return;
    }

    // Check if touching on desktop background (not on an icon or icon content)
    const isIcon = target.closest(".desktop-icon");
    const isIconContent = target.closest(".desktop-icon-content");

    // Only start selection if touching directly on the container or empty space
    if (!isIcon && !isIconContent && desktopIconsRef.current) {
      // Check if we're touching on the container itself or empty space
      if (
        target === event.currentTarget ||
        target === desktopIconsRef.current ||
        target.classList.contains("desktop-icons")
      ) {
        // Prevent default to avoid triggering click handlers and scrolling
        event.preventDefault();
        event.stopPropagation();
        // Start zone selection
        const rect = desktopIconsRef.current.getBoundingClientRect();
        const touch = event.touches[0];
        const startX = touch.clientX - rect.left;
        const startY = touch.clientY - rect.top;
        setIsSelecting(true);
        isSelectingRef.current = true;
        setSelectionBox({ startX, startY, endX: startX, endY: startY });
        // Don't clear selection here - we'll update it as we drag
      }
    }
  };

  const handleDesktopTouchMove = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (isSelecting && selectionBox && desktopIconsRef.current) {
      // Prevent scrolling while selecting
      event.preventDefault();
      const rect = desktopIconsRef.current.getBoundingClientRect();
      const touch = event.touches[0];
      const endX = touch.clientX - rect.left;
      const endY = touch.clientY - rect.top;
      setSelectionBox((prev) => (prev ? { ...prev, endX, endY } : null));

      // Calculate selection box bounds
      const left = Math.min(selectionBox.startX, endX);
      const top = Math.min(selectionBox.startY, endY);
      const right = Math.max(selectionBox.startX, endX);
      const bottom = Math.max(selectionBox.startY, endY);

      // Check which icons intersect with the selection box
      const selected = new Set<string>();
      desktopIconsData.forEach((icon) => {
        const iconRef = iconRefs[icon.name].current;
        if (iconRef) {
          const iconRect = iconRef.getBoundingClientRect();
          const iconLeft = iconRect.left - rect.left;
          const iconTop = iconRect.top - rect.top;
          const iconRight = iconLeft + iconRect.width;
          const iconBottom = iconTop + iconRect.height;

          // Check if icon intersects with selection box
          if (
            iconLeft < right &&
            iconRight > left &&
            iconTop < bottom &&
            iconBottom > top
          ) {
            selected.add(icon.name);
          }
        }
      });

      // Update selection - this will persist after touch end
      setSelectedIcons(selected);
      if (selected.size === 1) {
        setSelectedDesktopIcon(Array.from(selected)[0]);
      } else if (selected.size > 1) {
        setSelectedDesktopIcon(null); // Multiple selected, no single selection
      } else {
        setSelectedDesktopIcon(null);
      }
    }
  };

  const toggleVolumeMenu = () => {
    const icon = volumeIconRef.current;
    if (icon) {
      const rect = icon.getBoundingClientRect();
      setVolumeMenuPosition({
        left: rect.left + rect.width / 2,
        top: rect.top - 8, // position above the icon (popup translates itself)
      });
    }
    setIsVolumeMenuOpen((prev) => !prev);
  };

  const handleVolumeChange = (value: number) => {
    setVolumeLevel(value);
  };

  // Toggle fullscreen mode
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      // Enter fullscreen
      document.documentElement.requestFullscreen().catch(() => {
        // console.error("Error attempting to enable fullscreen:", err);
      });
    } else {
      // Exit fullscreen
      document.exitFullscreen().catch(() => {
        // console.error("Error attempting to exit fullscreen:", err);
      });
    }
  };

  // Handle fullscreen icon hover to show tooltip
  const handleFullscreenIconMouseEnter = () => {
    if (fullscreenIconRef.current) {
      const rect = fullscreenIconRef.current.getBoundingClientRect();
      // Position tooltip on top of the icon, centered horizontally
      setFullscreenTooltipPosition({
        top: rect.top - 20, // Position above the icon
        left: rect.left + rect.width / 2, // Center horizontally
      });
      setIsFullscreenTooltipVisible(true);
    }
  };

  const handleFullscreenIconMouseLeave = () => {
    setIsFullscreenTooltipVisible(false);
  };

  // Handle volume icon hover to show tooltip
  const handleVolumeIconMouseEnter = () => {
    if (volumeIconRef.current) {
      const rect = volumeIconRef.current.getBoundingClientRect();
      // Position tooltip on top of the icon, centered horizontally
      setVolumeTooltipPosition({
        top: rect.top - 20, // Position above the icon
        left: rect.left + rect.width / 2, // Center horizontally
      });
      setIsVolumeTooltipVisible(true);
    }
  };

  const handleVolumeIconMouseLeave = () => {
    setIsVolumeTooltipVisible(false);
  };

  const handleCRTIconMouseEnter = () => {
    if (crtIconRef.current) {
      const rect = crtIconRef.current.getBoundingClientRect();
      // Position tooltip on top of the icon, centered horizontally
      setCrtTooltipPosition({
        top: rect.top - 20, // Position above the icon
        left: rect.left + rect.width / 2, // Center horizontally
      });
      setIsCRTTooltipVisible(true);
    }
  };

  const handleCRTIconMouseLeave = () => {
    setIsCRTTooltipVisible(false);
  };

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        mozFullScreenElement?: Element | null;
        msFullscreenElement?: Element | null;
      };
      const isFullscreenActive = !!(
        document.fullscreenElement ||
        doc.webkitFullscreenElement ||
        doc.mozFullScreenElement ||
        doc.msFullscreenElement
      );
      setIsFullscreen(isFullscreenActive);
    };

    // Check initial state
    handleFullscreenChange();

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange
      );
      document.removeEventListener(
        "mozfullscreenchange",
        handleFullscreenChange
      );
      document.removeEventListener(
        "MSFullscreenChange",
        handleFullscreenChange
      );
    };
  }, []);

  // Handle clicks on desktop icons container (empty space between icons)
  const handleDesktopIconsContainerClick = (event: React.MouseEvent) => {
    // Don't clear selection if we just finished a zone selection
    // The selection state will be preserved from handleDesktopMouseMove
    if (isSelecting || isSelectingRef.current) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    // Check if we clicked directly on the container (empty space) and not on an icon
    const target = event.target as HTMLElement;
    // If clicking on the container itself (empty space), deselect and blur windows
    if (target === event.currentTarget) {
      setSelectedDesktopIcon(null);
      setSelectedIcons(new Set());
      blurAllWindows();
      return;
    }
    // If clicking on something that's not an icon or icon content, deselect and blur windows
    const isIcon = target.closest(".desktop-icon");
    if (!isIcon) {
      setSelectedDesktopIcon(null);
      setSelectedIcons(new Set());
      blurAllWindows();
    }
  };

  const handleDesktopIconsContainerContextMenu = (
    event: ReactMouseEvent<HTMLDivElement>
  ) => {
    const target = event.target as HTMLElement;
    const isIcon = target.closest(".desktop-icon");
    if (!isIcon) {
      openContextMenu(event, "desktop");
    }
  };

  const handleDesktopIconContextMenu = (
    event: ReactMouseEvent<HTMLDivElement>,
    iconName: string
  ) => {
    handleDesktopIconActivate(iconName);
    openContextMenu(event, "icon", iconName);
  };

  const handleContextMenuSelect = (
    itemId: string,
    menuState: DesktopContextMenuState
  ) => {
    if (menuState.type === "icon" && menuState.targetIcon) {
      if (itemId === "icon-open") {
        handleOpenProgram(menuState.targetIcon);
      } else if (itemId === "icon-properties") {
        handleOpenProperties(menuState.targetIcon);
      }
    } else if (menuState.type === "desktop") {
      if (itemId === "desktop-refresh") {
        refreshDesktopIcons();
      }
    }
    closeContextMenu();
  };

  const contextMenuItems =
    contextMenu.type === "icon"
      ? ICON_CONTEXT_MENU_ITEMS.map((item) => {
          // Disable properties for icons other than mycomputer
          if (item.id === "icon-properties" && contextMenu.targetIcon !== "mycomputer") {
            return { ...item, disabled: true };
          }
          return item;
        })
      : DESKTOP_CONTEXT_MENU_ITEMS;

  return (
    <section
      ref={mainScreenRef}
      className="screen-card main-screen"
      onClick={handleDesktopBackgroundClick}
      style={backgroundStyle}
    >
      <WindowsContainer />
      <div
        ref={startMenuRef}
        className={`startmenu${isStartMenuOpen ? " active" : ""}`}
        style={
          isStartMenuOpen
            ? {
                visibility: "visible",
                opacity: 1,
              }
            : undefined
        }
      >
        <div className="menutopbar">
          <img
            decoding="async"
            src={socialLinks.profilePictureUrl || "./assets/gui/boot/userlogin.png"}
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
                onClick={() => handleOpenProgram("projects")}
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/projects.webp"
                  alt="My Projects"
                />
                <div className="item-content">
                  <span className="item-title projects-bold">
                    Internet Explorer
                  </span>
                  <span className="item-description">View my work</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-youtube"
                data-action="open-url"
                data-url={socialLinks.youtube}
                tabIndex={0}
                aria-disabled="false"
                onClick={() => window.open(socialLinks.youtube, "_blank")}
              >
                <img
                  decoding="async"
                  src="./assets/socials/youtube.webp"
                  alt="YouTube"
                />
                <div className="item-content">
                  <span className="item-title projects-bold">YouTube</span>
                  <span className="item-description">Watch my videos</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-instagram"
                data-action="open-url"
                data-url={socialLinks.instagram}
                tabIndex={0}
                aria-disabled="false"
                onClick={() => window.open(socialLinks.instagram, "_blank")}
              >
                <img
                  decoding="async"
                  src="./assets/socials/Instagram_icon.png"
                  alt="Instagram"
                />
                <div className="item-content">
                  <span className="item-title projects-bold">Instagram</span>
                  <span className="item-description">Follow my updates</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-linkedin"
                data-action="open-url"
                data-url={socialLinks.linkedin}
                tabIndex={0}
                aria-disabled="false"
                onClick={() => window.open(socialLinks.linkedin, "_blank")}
              >
                <img
                  decoding="async"
                  src="./assets/socials/LinkedIn_icon.svg.png"
                  alt="LinkedIn"
                />
                <div className="item-content">
                  <span className="item-title projects-bold">LinkedIn</span>
                  <span className="item-description">Connect with me</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-contact"
                data-action="open-program"
                data-program-name="contact"
                tabIndex={0}
                aria-disabled="false"
                onClick={() => handleOpenProgram("contact")}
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
                data-program-name="about"
                tabIndex={0}
                aria-disabled="false"
                onClick={() => handleOpenProgram("about")}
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
                onClick={() => handleOpenProgram("mediaPlayer")}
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
                onClick={() => handleOpenProgram("paint")}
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
                onClick={() => handleOpenProgram("cmd")}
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
                id="menu-my-documents"
                data-action="open-program"
                data-program-name="mydocuments"
                tabIndex={0}
                aria-disabled="false"
                onClick={() => handleOpenProgram("mydocuments")}
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/My Documents.png"
                  alt="My Documents"
                />
                <div className="item-content">
                  <span className="item-title">My Documents</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-my-pictures"
                data-action="open-program"
                data-program-name="mydocuments"
                tabIndex={0}
                aria-disabled="false"
                onClick={() =>
                  handleOpenProgram("mydocuments", { initialPath: "pictures" })
                }
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/My Pictures.png"
                  alt="My Pictures"
                />
                <div className="item-content">
                  <span className="item-title">My Pictures</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-my-videos"
                data-action="open-program"
                data-program-name="mydocuments"
                tabIndex={0}
                aria-disabled="false"
                onClick={() =>
                  handleOpenProgram("mydocuments", { initialPath: "videos" })
                }
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/My Videos.png"
                  alt="My Videos"
                />
                <div className="item-content">
                  <span className="item-title">My Videos</span>
                </div>
              </li>
              <li
                className="menu-item"
                id="menu-my-music"
                data-action="open-program"
                data-program-name="mydocuments"
                tabIndex={0}
                aria-disabled="false"
                onClick={() =>
                  handleOpenProgram("mydocuments", { initialPath: "music" })
                }
              >
                <img
                  decoding="async"
                  src="./assets/gui/desktop/My Music.png"
                  alt="My Music"
                />
                <div className="item-content">
                  <span className="item-title">My Music</span>
                </div>
              </li>{" "}
              <li
                className="menu-item"
                id="menu-mycomputer"
                data-action="open-program"
                data-program-name="mycomputer"
                tabIndex={0}
                aria-disabled="false"
                onClick={() => handleOpenProgram("mycomputer")}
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
                style={{ position: "relative", width: "100%" }}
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
                    position: "absolute",
                    right: 8,
                    top: "50%",
                    transform: "translateY(-50%) scaleX(0.5)",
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
                className="menu-item menu-item-help"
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
                className="menu-item menu-item-search"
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
            <div
              className="footer-button"
              id="btn-log-off"
              data-action="log-off"
              onClick={() => handleFooterButtonClick("log-off")}
            >
              <img
                decoding="async"
                loading="lazy"
                src="./assets/gui/start-menu/logoff.webp"
                alt="Log Off"
              />
              <span>Log Off</span>
            </div>
            <div
              className="footer-button"
              id="btn-shut-down"
              data-action="shut-down"
              onClick={() => handleFooterButtonClick("shut-down")}
            >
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
        className={`desktop-icons${isDesktopRefreshing ? " refreshing" : ""}`}
        id="desktop-icons"
        style={desktopIconStyle}
        onContextMenu={handleDesktopIconsContainerContextMenu}
        onClick={handleDesktopIconsContainerClick}
        onMouseDown={handleDesktopMouseDown}
        onMouseMove={handleDesktopMouseMove}
        onMouseLeave={() => {
          // Only clear selection box on mouse leave, but keep the selected icons
          if (isSelecting) {
            setIsSelecting(false);
            setSelectionBox(null);
            isSelectingRef.current = false;
          }
        }}
        onTouchStart={handleDesktopTouchStart}
        onTouchMove={handleDesktopTouchMove}
        onTouchEnd={() => {
          // Only clear selection box on touch end, but keep the selected icons
          // The global touchend handler will handle the cleanup
          if (isSelecting) {
            setIsSelecting(false);
            setSelectionBox(null);
            isSelectingRef.current = false;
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
        {desktopIconsData.map((icon, index) => {
          const savedPosition = iconPositions[icon.name];
          
          // Calculate default position based on grid (wraps to multiple columns)
          let defaultPosition: IconPosition;
          const { cols, rows } = gridDimensions;
          const col = Math.floor(index / rows);
          const row = index % rows;
          
          if (col < cols) {
            // Icon fits in available columns
            defaultPosition = {
              x: col * GRID_STEP + DESKTOP_PADDING_X,
              y: row * GRID_STEP + DESKTOP_PADDING_Y,
            };
          } else {
            // Icon is beyond available columns - use fallback (will be repositioned by validation)
            defaultPosition = {
              x: DESKTOP_PADDING_X,
              y: (index % rows) * GRID_STEP + DESKTOP_PADDING_Y,
            };
          }
          
          // Use saved position if available, otherwise use calculated default
          const position = savedPosition || defaultPosition;
          
          const isDragging = draggingIcon === icon.name;

          return (
            <Draggable
              key={icon.name}
              nodeRef={iconRefs[icon.name]}
              position={position}
              onStart={() => handleIconDragStart(icon.name)}
              onDrag={(_e, data) => handleIconDrag(icon.name, data)}
              onStop={(_e, data) => handleIconDragStop(icon.name, data)}
            >
              <div
                ref={iconRefs[icon.name]}
                className={`desktop-icon${
                  selectedDesktopIcon === icon.name ||
                  selectedIcons.has(icon.name)
                    ? " selected"
                    : ""
                }${isDragging ? " dragging" : ""}${selectedIcons.has(icon.name) ? " multi-selected" : ""}`}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                }}
                onClick={(e) => {
                  // Stop propagation to prevent container click handler from firing
                  e.stopPropagation();
                  // Only activate on single click if not dragging
                  if (!isDragging && e.detail === 1) {
                    setTimeout(() => {
                      if (draggingIcon !== icon.name) {
                        handleDesktopIconActivate(icon.name, e);
                      }
                    }, 100);
                  }
                }}
                onDoubleClick={() => {
                  handleOpenProgram(icon.name);
                }}
                onTouchStart={(e) => handleDesktopIconTouchStart(e, icon.name)}
                onContextMenu={(event) =>
                  handleDesktopIconContextMenu(event, icon.name)
                }
                onKeyDown={(event) =>
                  handleDesktopIconKeyDown(event, icon.name)
                }
                aria-label={`Open ${icon.label}`}
                role="button"
                tabIndex={0}
                data-program-name={icon.name}
              >
                <div className="desktop-icon-content">
                  <img
                    alt={icon.alt}
                    src={icon.image}
                    loading="eager"
                    draggable="false"
                  />
                  <span>{icon.label}</span>
                </div>
              </div>
            </Draggable>
          );
        })}
      </div>
      <div
        className="all-programs-menu"
        style={{
          display: isAllProgramsOpen ? "block" : "none",
          visibility: isAllProgramsOpen ? "visible" : "hidden",
          left: `${allProgramsMenuPosition.left}px`,
          top: `${allProgramsMenuPosition.top}px`,
          position: "absolute",
        }}
        onMouseEnter={handleAllProgramsEnter}
        onMouseLeave={handleAllProgramsLeave}
        ref={allProgramsMenuRef}
      >
        <ul className="all-programs-items">
          <li
            className="all-programs-item"
            style={{ position: "relative", width: "100%" }}
            ref={accessoriesTriggerRef}
            onMouseEnter={handleAccessoriesEnter}
            onMouseLeave={handleAccessoriesLeave}
          >
            <img
              decoding="async"
              src="./assets/gui/icons/Start Menu Programs.png"
              alt="Accessories"
            />
            <span>Accessories</span>
            <span
              className="mut-menu-arrow"
              style={{
                position: "absolute",
                right: 8,
                top: "50%",
                transform: "translateY(-50%) scaleX(0.5)",
                fontSize: 10,
              }}
            >
              ►
            </span>
          </li>
          <li
            className="all-programs-item"
            style={{ position: "relative", width: "100%" }}
            ref={gamesTriggerRef}
            onMouseEnter={handleGamesEnter}
            onMouseLeave={handleGamesLeave}
          >
            <img
              decoding="async"
              src="./assets/gui/icons/Start Menu Programs.png"
              alt="Media Player"
            />
            <span>Games</span>
            <span
              className="mut-menu-arrow"
              style={{
                position: "absolute",
                right: 8,
                top: "50%",
                transform: "translateY(-50%) scaleX(0.5)",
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
            onClick={() => handleOpenProgram("mycomputer")}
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
            Internet Explorer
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
            onClick={() => handleOpenProgram("mediaPlayer")}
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
            data-program-name="about"
            onClick={() => handleOpenProgram("about")}
          >
            <img
              decoding="async"
              src="./assets/gui/desktop/MSN Messenger.png"
              alt="MSN Messenger"
            />
            Shamlan's Messenger
          </li>
        </ul>
      </div>
      <div
        className="games-menu"
        style={{
          display: isGamesOpen ? "block" : "none",
          visibility: isGamesOpen ? "visible" : "hidden",
          left: `${gamesMenuPosition.left}px`,
          top: `${gamesMenuPosition.top}px`,
          position: "absolute",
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
            onClick={() => handleOpenProgram("minesweeper")}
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
            onClick={() => handleOpenProgram("pinball")}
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
        className="accessories-menu"
        style={{
          display: isAccessoriesOpen ? "block" : "none",
          visibility: isAccessoriesOpen ? "visible" : "hidden",
          left: `${accessoriesMenuPosition.left}px`,
          top: `${accessoriesMenuPosition.top}px`,
          position: "absolute",
        }}
        onMouseEnter={handleAccessoriesEnter}
        onMouseLeave={handleAccessoriesLeave}
        ref={accessoriesMenuRef}
      >
        <ul className="accessories-items">
          <li
            className="accessories-item"
            data-action="open-program"
            data-program-name="notepad"
            onClick={() => handleOpenProgram("notepad")}
          >
            <img
              decoding="async"
              src="./assets/gui/icons/Notepad.png"
              alt="Notepad"
            />
            Notepad
          </li>
          <li
            className="accessories-item"
            data-action="open-program"
            data-program-name="paint"
            onClick={() => handleOpenProgram("paint")}
          >
            <img
              decoding="async"
              src="./assets/gui/start-menu/paint.webp"
              alt="Paint"
            />
            Paint
          </li>
          <li
            className="accessories-item"
            data-action="open-program"
            data-program-name="cmd"
            onClick={() => handleOpenProgram("cmd")}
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
        className="recently-used-menu"
        style={{
          display: isRecentlyUsedOpen ? "block" : "none",
          visibility: isRecentlyUsedOpen ? "visible" : "hidden",
          left: `${recentlyUsedMenuPosition.left}px`,
          top: `${recentlyUsedMenuPosition.top}px`,
          position: "absolute",
        }}
        onMouseEnter={handleRecentlyUsedEnter}
        onMouseLeave={handleRecentlyUsedLeave}
        ref={recentlyUsedMenuRef}
      >
        <ul className="recently-used-items">
          {recentlyUsedPrograms.length === 0 ? (
            <li
              className="recently-used-item disabled"
              data-action="open-program"
              data-program-name="program3"
            >
              (Empty)
            </li>
          ) : (
            recentlyUsedPrograms.map((programName) => {
              const info = programInfo[programName];
              if (!info) return null;
              return (
                <li
                  key={programName}
                  className="recently-used-item"
                  data-action="open-program"
                  data-program-name={programName}
                  onClick={() => handleOpenProgram(programName)}
                >
                  <img decoding="async" src={info.icon} alt={info.name} />
                  {info.name}
                </li>
              );
            })
          )}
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
          <img
            alt="Start"
            src={
              isStartMenuOpen
                ? "assets/gui/taskbar/start-pressed.webp"
                : "assets/gui/taskbar/start-button.webp"
            }
          />
        </button>
        <div className="taskbar-programs" ref={taskbarProgramsRef}>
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
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleDesktopButtonClick();
              }
            }}
          />
          {windows.map((window) => {
            const isActive = getActiveWindow()?.id === window.id;
            return (
              <div
                key={window.id}
                className={`taskbar-item ${isActive ? "active" : ""} ${window.minimized ? "minimized" : ""} ${taskbarIconOnly ? "icon-only" : ""}`}
                id={`taskbar-${window.id}`}
                data-window-id={window.id}
                data-program-id={window.id}
                style={{ display: "flex" }}
                onClick={() => handleTaskbarItemClick(window.id)}
                onContextMenu={(e) =>
                  handleTaskbarItemContextMenu(e, window.id)
                }
              >
                <img decoding="async" src={window.icon} alt={window.title} />
                <span>{window.title}</span>
              </div>
            );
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
                alt="Volume"
                src="./assets/gui/taskbar/Volume.png"
                className="interactive tray-volume-icon"
                aria-label="Adjust volume"
                data-tooltip="Volume"
                role="button"
                tabIndex={0}
                ref={volumeIconRef}
                onClick={toggleVolumeMenu}
                onMouseEnter={handleVolumeIconMouseEnter}
                onMouseLeave={handleVolumeIconMouseLeave}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleVolumeMenu();
                  }
                }}
              />
              {isVolumeTooltipVisible && (
                <div
                  className="dynamic-tooltip dynamic-tooltip-style"
                  style={{
                    display: "block",
                    top: `${volumeTooltipPosition.top}px`,
                    left: `${volumeTooltipPosition.left}px`,
                    transform: "translateX(-50%)", // Center the tooltip horizontally
                  }}
                >
                  Volume
                </div>
              )}
              <img
                ref={crtIconRef}
                alt="CRT Toggle"
                src="./assets/gui/taskbar/crt.webp"
                className="interactive tray-crt-toggle"
                aria-label={
                  isCRTEffectsEnabled
                    ? "Turn off CRT effects"
                    : "Turn on CRT effects"
                }
                data-tooltip={
                  isCRTEffectsEnabled ? "CRT Effects: ON" : "CRT Effects: OFF"
                }
                role="button"
                tabIndex={0}
                onClick={handleCRTIconClick}
                onKeyDown={handleCRTIconKeyDown}
                onMouseEnter={handleCRTIconMouseEnter}
                onMouseLeave={handleCRTIconMouseLeave}
              />
              {isCRTTooltipVisible && (
                <div
                  className="dynamic-tooltip dynamic-tooltip-style"
                  style={{
                    display: "block",
                    top: `${crtTooltipPosition.top}px`,
                    left: `${crtTooltipPosition.left}px`,
                    transform: "translateX(-50%)", // Center the tooltip horizontally
                  }}
                >
                  {isCRTEffectsEnabled ? "CRT Effects: ON" : "CRT Effects: OFF"}
                </div>
              )}
              <img
                ref={fullscreenIconRef}
                alt="Fullscreen"
                src="./assets/gui/taskbar/fullscreen.webp"
                className="interactive desktop-only tray-fullscreen-icon"
                aria-label={
                  isFullscreen
                    ? "Exit fullscreen mode"
                    : "Enter fullscreen mode"
                }
                data-tooltip={
                  isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"
                }
                role="button"
                tabIndex={0}
                onClick={toggleFullscreen}
                onMouseEnter={handleFullscreenIconMouseEnter}
                onMouseLeave={handleFullscreenIconMouseLeave}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleFullscreen();
                  }
                }}
              />
              {isFullscreenTooltipVisible && (
                <div
                  className="dynamic-tooltip dynamic-tooltip-style"
                  style={{
                    display: "block",
                    top: `${fullscreenTooltipPosition.top}px`,
                    left: `${fullscreenTooltipPosition.left}px`,
                    transform: "translateX(-50%)", // Center the tooltip horizontally
                  }}
                >
                  {isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
                </div>
              )}
            </div>

            <div className="time" aria-label="Current time" aria-live="polite">
              {currentTime || "1:00 PM"}
            </div>
          </div>
        </div>
      </div>
      {isVolumeMenuOpen &&
        createPortal(
          <div
            ref={volumeMenuRef}
            className="volume-popup"
            style={{
              left: volumeMenuPosition.left,
              top: volumeMenuPosition.top,
              transform: "translate(-50%, -100%)",
            }}
          >
            <div className="volume-popup-header">
              <span>Volume</span>
            </div>
            <div className="volume-mute">
              <input type="checkbox" id="volume-mute" />
              <label htmlFor="volume-mute">Mute</label>
            </div>
            <div className="volume-slider">
              <div className="is-vertical">
                <input
                  id="range28"
                  className="has-box-indicator"
                  type="range"
                  step="1"
                  min={0}
                  max={100}
                  value={volumeLevel}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label="Volume level"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
      <DesktopContextMenu
        state={contextMenu}
        items={contextMenuItems}
        onSelect={handleContextMenuSelect}
      />
      {taskbarContextMenu.visible && taskbarContextMenu.windowId && (
        <DesktopContextMenu
          state={{
            visible: taskbarContextMenu.visible,
            x: taskbarContextMenu.x,
            y: taskbarContextMenu.y,
            type: "desktop",
            targetIcon: null,
          }}
          items={TASKBAR_CONTEXT_MENU_ITEMS.map((item) => {
            const window = windows.find(
              (w) => w.id === taskbarContextMenu.windowId
            );
            if (!window) return { ...item, disabled: true };

            if (item.id === "restore") {
              // Disable if window is already restored (not minimized and not maximized)
              return {
                ...item,
                disabled: !window.minimized && !window.maximized,
              };
            }
            if (item.id === "minimize") {
              // Disable if window is already minimized
              return {
                ...item,
                disabled: window.minimized,
              };
            }
            if (item.id === "maximize") {
              // Disable if window is already maximized
              return {
                ...item,
                disabled: window.maximized,
              };
            }
            return item;
          })}
          onSelect={(itemId) => handleTaskbarContextMenuSelect(itemId)}
        />
      )}

      {/* Shutdown/Logoff Modal - rendered via portal outside main-screen to avoid filter */}
      {createPortal(
        <ShutdownModal
          type={shutdownModal.type}
          isOpen={shutdownModal.isOpen}
          onClose={handleModalClose}
          onRestart={handleRestartWithClose}
          onLogoff={handleLogoffWithClose}
          onShutdown={handleShutdownWithClose}
        />,
        document.body
      )}

      {/* MSN Notification */}
      <MSNNotification
        show={showMSNNotification}
        onClose={() => setShowMSNNotification(false)}
        windows={windows}
        onOpenMSN={openMSNWindow}
      />
    </section>
  );
}

export default MainScreen;
