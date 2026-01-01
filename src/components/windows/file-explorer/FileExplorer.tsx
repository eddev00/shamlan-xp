import { useState, useRef, useEffect } from "react";
import { useWindows } from "../../../contexts/WindowContext";
import type { NotepadPayload } from "../notepad/Notepad";
import type { PDFReaderPayload } from "../pdf-reader/PDFReader";
import { getDocumentsRootItems, getDocumentsFolderItems, getDocumentsFolderItemsAsync } from "../../../config/documentsConfig";
import "./FileExplorer.css";

export type FileSystemItem = {
  id: string;
  name: string;
  type: "drive" | "folder" | "file";
  icon?: string;
  children?: FileSystemItem[];
  size?: string;
  modified?: string;
  extension?: string;
  content?: string;
  imageSrc?: string;
};

type FileExplorerProps = {
  rootPath: string;
  rootName: string;
  rootIcon: string;
  initialPath?: string;
};

export function FileExplorer({
  rootPath,
  rootName,
  rootIcon,
  initialPath,
}: FileExplorerProps) {
  const FOLDER_ICON = "./assets/gui/icons/Folder Closed.png";
  const MY_MUSIC_ICON = "./assets/gui/desktop/My Music.png";
  const MY_PICTURES_ICON = "./assets/gui/desktop/My Pictures.png";
  const MY_VIDEOS_ICON = "./assets/gui/desktop/My Videos.png";
  const FILE_ICON = "./assets/gui/icons/Generic Document.png";
  const TEXT_FILE_ICON = "./assets/gui/icons/Generic Text Document.png";
  const IMAGE_FILE_ICON = "./assets/gui/icons/JPG.png";
  const PDF_FILE_ICON = "./assets/gui/icons/pdf-file.webp";
  const AUDIO_FILE_ICON = "./assets/gui/icons/Generic Audio.png";
  const VIDEO_FILE_ICON = "./assets/gui/icons/video-file.webp";
  const DRIVE_ICON = "./assets/gui/icons/Local Disk.png";
  const CD_ICON = "./assets/gui/icons/CD-RW.png";
  const NOTEPAD_ICON = "./assets/gui/icons/Notepad.png";
  const WMP_ICON = "./assets/gui/start-menu/mediaPlayer.webp";
  const { openWindow, windows, minimizeWindow, blurAllWindows, focusWindow, updateWindowProperty, closeWindow } = useWindows();
  // Check if screen width is less than 450px - force maximized on small screens
  const [isSmallScreen, setIsSmallScreen] = useState(() => globalThis.window.innerWidth < 450);
  const [currentPath, setCurrentPath] = useState<string[]>(
    initialPath ? [initialPath] : [rootPath]
  );

  // Update isSmallScreen on window resize
  useEffect(() => {
    const handleResize = () => {
      setIsSmallScreen(globalThis.window.innerWidth < 450);
    };
    globalThis.window.addEventListener('resize', handleResize);
    return () => globalThis.window.removeEventListener('resize', handleResize);
  }, []);
  const [pathHistory, setPathHistory] = useState<string[][]>([[rootPath]]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [activeSubmenu, setActiveSubmenu] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<
    "thumbview" | "tileview" | "iconview" | "listview"
  >("tileview");
  const [showViewPicker, setShowViewPicker] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    new Set(["details"])
  );
  
  // State for Sanity files in each folder
  const [sanityFolderItems, setSanityFolderItems] = useState<Record<string, FileSystemItem[]>>({});

  // Navbar / submenu refs
  const menuBarRef = useRef<HTMLUListElement | null>(null);
  const viewPickerRef = useRef<HTMLDivElement | null>(null);
  
  // Track double-tap state for touch devices
  const lastTapRef = useRef<Record<string, { time: number; x: number; y: number }>>({});
  const DOUBLE_TAP_DELAY = 300; // ms
  const DOUBLE_TAP_DISTANCE = 50; // pixels
  
  // Track items that were opened via touch to prevent duplicate click events on mobile
  const touchHandledRef = useRef<Record<string, number>>({});
  const TOUCH_HANDLED_TIMEOUT = 500; // ms - time to ignore click events after touch

  // File system data
  const fileSystem: Record<string, FileSystemItem[]> = {
    [rootPath]:
      rootPath === "mycomputer"
        ? [
            { id: "c", name: "Local Disk (C:)", type: "drive", icon: DRIVE_ICON },
            { id: "d", name: "Local Disk (D:)", type: "drive", icon: DRIVE_ICON },
            { id: "cd", name: "CD Drive (E:)", type: "drive", icon: CD_ICON },
          ]
        : rootPath === "mydocuments"
        ? getDocumentsRootItems()
        : [
            {
              id: "music",
              name: "My Music",
              type: "folder",
              icon: MY_MUSIC_ICON,
            },
            {
              id: "pictures",
              name: "My Pictures",
              type: "folder",
              icon: MY_PICTURES_ICON,
            },
            {
              id: "videos",
              name: "My Videos",
              type: "folder",
              icon: MY_VIDEOS_ICON,
            },
          ],
    // Use configuration for mydocuments root
    mydocuments: getDocumentsRootItems(),
    c: [
      { id: "c-windows", name: "Windows", type: "folder", icon: FOLDER_ICON },
      { id: "c-programfiles", name: "Program Files", type: "folder", icon: FOLDER_ICON },
      { id: "c-documents", name: "Documents and Settings", type: "folder", icon: FOLDER_ICON },
      { id: "c-donotopen", name: "Do not open", type: "folder", icon: FOLDER_ICON },
    ],
    "c-windows": [
      { id: "windows-system32", name: "System32", type: "folder", icon: FOLDER_ICON },
      { id: "windows-system", name: "System", type: "folder", icon: FOLDER_ICON },
      { id: "windows-temp", name: "Temp", type: "folder", icon: FOLDER_ICON },
      { id: "windows-fonts", name: "Fonts", type: "folder", icon: FOLDER_ICON },
      { id: "windows-help", name: "Help", type: "folder", icon: FOLDER_ICON },
      { id: "windows-drivers", name: "Driver Cache", type: "folder", icon: FOLDER_ICON },
      {
        id: "windows-winini",
        name: "win.ini",
        type: "file",
        icon: FILE_ICON,
        extension: "ini",
        size: "2 KB",
        modified: "08/23/2001 5:00 AM",
        content: "; for 16-bit app support\n[fonts]\n[extensions]\n[mci extensions]\n[files]\n[Mail]\nMAPI=1\n",
      },
      {
        id: "windows-systemini",
        name: "system.ini",
        type: "file",
        icon: FILE_ICON,
        extension: "ini",
        size: "1 KB",
        modified: "08/23/2001 5:00 AM",
        content: "; for 16-bit app support\n[boot]\n[386Enh]\n[drivers]\n",
      },
      {
        id: "windows-readme",
        name: "readme.txt",
        type: "file",
        icon: TEXT_FILE_ICON,
        extension: "txt",
        size: "8 KB",
        modified: "08/23/2001 5:00 AM",
        content: "Microsoft Windows XP\n\nWelcome to Windows XP!\n\nThis folder contains important system files.\nPlease do not modify or delete files in this directory.",
      },
    ],
    "windows-system32": [
      { id: "system32-config", name: "config", type: "folder", icon: FOLDER_ICON },
      { id: "system32-drivers", name: "drivers", type: "folder", icon: FOLDER_ICON },
      { id: "system32-spool", name: "spool", type: "folder", icon: FOLDER_ICON },
      {
        id: "system32-ntdll",
        name: "ntdll.dll",
        type: "file",
        icon: FILE_ICON,
        extension: "dll",
        size: "1.2 MB",
        modified: "08/23/2001 5:00 AM",
      },
      {
        id: "system32-kernel32",
        name: "kernel32.dll",
        type: "file",
        icon: FILE_ICON,
        extension: "dll",
        size: "984 KB",
        modified: "08/23/2001 5:00 AM",
      },
      {
        id: "system32-user32",
        name: "user32.dll",
        type: "file",
        icon: FILE_ICON,
        extension: "dll",
        size: "560 KB",
        modified: "08/23/2001 5:00 AM",
      },
      {
        id: "system32-gdi32",
        name: "gdi32.dll",
        type: "file",
        icon: FILE_ICON,
        extension: "dll",
        size: "248 KB",
        modified: "08/23/2001 5:00 AM",
      },
      {
        id: "system32-cmd",
        name: "cmd.exe",
        type: "file",
        icon: FILE_ICON,
        extension: "exe",
        size: "236 KB",
        modified: "08/23/2001 5:00 AM",
      },
      {
        id: "system32-notepad",
        name: "notepad.exe",
        type: "file",
        icon: FILE_ICON,
        extension: "exe",
        size: "64 KB",
        modified: "08/23/2001 5:00 AM",
      },
    ],
    "windows-system": [
      {
        id: "system-oleaut32",
        name: "oleaut32.dll",
        type: "file",
        icon: FILE_ICON,
        extension: "dll",
        size: "584 KB",
        modified: "08/23/2001 5:00 AM",
      },
      {
        id: "system-ole32",
        name: "ole32.dll",
        type: "file",
        icon: FILE_ICON,
        extension: "dll",
        size: "1.1 MB",
        modified: "08/23/2001 5:00 AM",
      },
    ],
    "windows-temp": [
      {
        id: "temp-tmp1",
        name: "tmp1.tmp",
        type: "file",
        icon: FILE_ICON,
        extension: "tmp",
        size: "0 KB",
        modified: "11/24/2025 2:30 PM",
      },
      {
        id: "temp-tmp2",
        name: "tmp2.tmp",
        type: "file",
        icon: FILE_ICON,
        extension: "tmp",
        size: "0 KB",
        modified: "11/24/2025 2:25 PM",
      },
    ],
    "windows-fonts": [
      {
        id: "fonts-arial",
        name: "arial.ttf",
        type: "file",
        icon: FILE_ICON,
        extension: "ttf",
        size: "132 KB",
        modified: "08/23/2001 5:00 AM",
      },
      {
        id: "fonts-times",
        name: "times.ttf",
        type: "file",
        icon: FILE_ICON,
        extension: "ttf",
        size: "124 KB",
        modified: "08/23/2001 5:00 AM",
      },
      {
        id: "fonts-courier",
        name: "cour.ttf",
        type: "file",
        icon: FILE_ICON,
        extension: "ttf",
        size: "128 KB",
        modified: "08/23/2001 5:00 AM",
      },
    ],
    "windows-help": [
      {
        id: "help-windows",
        name: "windows.chm",
        type: "file",
        icon: FILE_ICON,
        extension: "chm",
        size: "2.4 MB",
        modified: "08/23/2001 5:00 AM",
      },
      {
        id: "help-troubleshoot",
        name: "troubleshoot.chm",
        type: "file",
        icon: FILE_ICON,
        extension: "chm",
        size: "856 KB",
        modified: "08/23/2001 5:00 AM",
      },
    ],
    "windows-drivers": [
      {
        id: "drivers-i386",
        name: "i386",
        type: "folder",
        icon: FOLDER_ICON,
      },
    ],
    "c-programfiles": [
      { id: "pf-common", name: "Common Files", type: "folder", icon: FOLDER_ICON },
      { id: "pf-internetexplorer", name: "Internet Explorer", type: "folder", icon: FOLDER_ICON },
      { id: "pf-windowsmedia", name: "Windows Media Player", type: "folder", icon: FOLDER_ICON },
      { id: "pf-outlookexpress", name: "Outlook Express", type: "folder", icon: FOLDER_ICON },
      { id: "pf-microsoftoffice", name: "Microsoft Office", type: "folder", icon: FOLDER_ICON },
      { id: "pf-adobe", name: "Adobe", type: "folder", icon: FOLDER_ICON },
      { id: "pf-games", name: "Games", type: "folder", icon: FOLDER_ICON },
    ],
    "pf-common": [
      { id: "common-microsoft", name: "Microsoft Shared", type: "folder", icon: FOLDER_ICON },
      { id: "common-system", name: "System", type: "folder", icon: FOLDER_ICON },
      {
        id: "common-readme",
        name: "readme.txt",
        type: "file",
        icon: TEXT_FILE_ICON,
        extension: "txt",
        size: "3 KB",
        modified: "08/23/2001 5:00 AM",
        content: "Common Files\n\nThis folder contains shared files used by multiple programs.\n",
      },
    ],
    "pf-internetexplorer": [
      {
        id: "ie-iexplore",
        name: "iexplore.exe",
        type: "file",
        icon: FILE_ICON,
        extension: "exe",
        size: "1.2 MB",
        modified: "08/23/2001 5:00 AM",
      },
      {
        id: "ie-plugins",
        name: "PLUGINS",
        type: "folder",
        icon: FOLDER_ICON,
      },
      {
        id: "ie-connectionwizard",
        name: "Connection Wizard",
        type: "folder",
        icon: FOLDER_ICON,
      },
    ],
    "pf-windowsmedia": [
      {
        id: "wmp-wmplayer",
        name: "wmplayer.exe",
        type: "file",
        icon: FILE_ICON,
        extension: "exe",
        size: "2.1 MB",
        modified: "08/23/2001 5:00 AM",
      },
      {
        id: "wmp-skins",
        name: "Skins",
        type: "folder",
        icon: FOLDER_ICON,
      },
      {
        id: "wmp-plugins",
        name: "Plugins",
        type: "folder",
        icon: FOLDER_ICON,
      },
    ],
    "pf-outlookexpress": [
      {
        id: "oe-msimn",
        name: "msimn.exe",
        type: "file",
        icon: FILE_ICON,
        extension: "exe",
        size: "1.8 MB",
        modified: "08/23/2001 5:00 AM",
      },
      {
        id: "oe-stationery",
        name: "Stationery",
        type: "folder",
        icon: FOLDER_ICON,
      },
    ],
    "pf-microsoftoffice": [
      { id: "office-office", name: "Office10", type: "folder", icon: FOLDER_ICON },
      {
        id: "office-readme",
        name: "readme.txt",
        type: "file",
        icon: TEXT_FILE_ICON,
        extension: "txt",
        size: "12 KB",
        modified: "05/31/2001 3:00 PM",
        content: "Microsoft Office XP\n\nWelcome to Microsoft Office!\n\nThis installation includes:\n- Microsoft Word\n- Microsoft Excel\n- Microsoft PowerPoint\n- Microsoft Outlook\n",
      },
    ],
    "pf-adobe": [
      { id: "adobe-acrobat", name: "Acrobat 5.0", type: "folder", icon: FOLDER_ICON },
      {
        id: "adobe-reader",
        name: "Acrobat Reader 5.0",
        type: "folder",
        icon: FOLDER_ICON,
      },
    ],
    "pf-games": [
      {
        id: "games-solitaire",
        name: "Solitaire",
        type: "folder",
        icon: FOLDER_ICON,
      },
      {
        id: "games-minesweeper",
        name: "Minesweeper",
        type: "folder",
        icon: FOLDER_ICON,
      },
      {
        id: "games-pinball",
        name: "Pinball",
        type: "folder",
        icon: FOLDER_ICON,
      },
    ],
    // Do not open nested structure (10 levels deep) - gradually changing from ordering to begging
    "c-donotopen": [
      { id: "donotopen-level1", name: "Do not open", type: "folder", icon: FOLDER_ICON },
    ],
    "donotopen-level1": [
      { id: "level1-level2", name: "Stop", type: "folder", icon: FOLDER_ICON },
    ],
    "level1-level2": [
      { id: "level2-level3", name: "Dont open this", type: "folder", icon: FOLDER_ICON },
    ],
    "level2-level3": [
      { id: "level3-level4", name: "Please stop", type: "folder", icon: FOLDER_ICON },
    ],
    "level3-level4": [
      { id: "level4-level5", name: "I beg you", type: "folder", icon: FOLDER_ICON },
    ],
    "level4-level5": [
      { id: "level5-level6", name: "please dont", type: "folder", icon: FOLDER_ICON },
    ],
    "level5-level6": [
      { id: "level6-level7", name: "im begging", type: "folder", icon: FOLDER_ICON },
    ],
    "level6-level7": [
      { id: "level7-level8", name: "please", type: "folder", icon: FOLDER_ICON },
    ],
    "level7-level8": [
      { id: "level8-level9", name: "dont", type: "folder", icon: FOLDER_ICON },
    ],
    "level8-level9": [
      { id: "level9-giphy", name: "your greed sickens me", type: "folder", icon: FOLDER_ICON },
    ],
    "level9-giphy": [
      {
        id: "giphy-file",
        name: "is this you.gif",
        type: "file",
        icon: IMAGE_FILE_ICON,
        extension: "gif",
        imageSrc: "/assets/gifs/giphy (1).gif",
        size: "168 KB",
        modified: "08/23/2001 5:00 AM",
      },
    ],
    d: [
      { id: "d-folder1", name: "Folder 1", type: "folder", icon: FOLDER_ICON },
      { id: "d-folder2", name: "Folder 2", type: "folder", icon: FOLDER_ICON },
    ],
    // Use configuration for documents folders
    music: getDocumentsFolderItems("music"),
    pictures: getDocumentsFolderItems("pictures"),
    videos: getDocumentsFolderItems("videos"),
  };

  // Load dynamic items (folders + files from Sanity) whenever the path changes
  // Only for documents-related folders, not system folders like "mycomputer", "c", etc.
  useEffect(() => {
    const currentLocation = currentPath[currentPath.length - 1];
    // Only load Sanity items for documents-related folders
    const documentsFolders = ['mydocuments', 'music', 'pictures', 'videos'];
    // Also check if it's a dynamic folder from Sanity (not in static fileSystem)
    const isSystemFolder = fileSystem[currentLocation] !== undefined && !documentsFolders.includes(currentLocation);
    
    if (!isSystemFolder) {
      getDocumentsFolderItemsAsync(currentLocation)
        .then((items) => {
          setSanityFolderItems((prev) => ({
            ...prev,
            [currentLocation]: items,
          }));
        })
        .catch(() => {
          // Silently ignore errors; static filesystem will continue to work
        });
    }
  }, [currentPath.join('/')]); // Use path string as dependency to reload when path changes

  const getCurrentItems = (): FileSystemItem[] => {
    const currentLocation = currentPath[currentPath.length - 1];
    // Check if this is a system folder (like "mycomputer", "c", etc.)
    const documentsFolders = ['mydocuments', 'music', 'pictures', 'videos'];
    const isSystemFolder = fileSystem[currentLocation] !== undefined && !documentsFolders.includes(currentLocation);
    
    // For system folders, always use the static fileSystem
    if (isSystemFolder) {
      return fileSystem[currentLocation] || [];
    }
    
    // For documents-related folders, check if we have dynamic items loaded
    if (sanityFolderItems[currentLocation] !== undefined) {
      return sanityFolderItems[currentLocation];
    }

    // Otherwise, check configuration-based items
    const configItems = getDocumentsFolderItems(currentLocation);
    if (configItems.length > 0) {
      return configItems;
    }
    return fileSystem[currentLocation] || [];
  };

  const getItemIcon = (item: FileSystemItem) => {
    if (item.icon) return item.icon;
    
    // Check fileType from Sanity first (for files without extensions in name)
    const itemWithType = item as typeof item & { fileType?: string };
    if (itemWithType.fileType === 'text') return TEXT_FILE_ICON;
    if (itemWithType.fileType === 'image') return IMAGE_FILE_ICON;
    if (itemWithType.fileType === 'pdf') return PDF_FILE_ICON;
    if (itemWithType.fileType === 'audio') return AUDIO_FILE_ICON;
    if (itemWithType.fileType === 'video') return VIDEO_FILE_ICON;
    
    if (item.extension === "txt" || item.name.toLowerCase().endsWith(".txt")) {
      return TEXT_FILE_ICON;
    }
    const lowerName = item.name.toLowerCase();
    if (
      item.extension === "jpg" ||
      item.extension === "jpeg" ||
      item.extension === "png" ||
      item.extension === "gif" ||
      lowerName.endsWith(".jpg") ||
      lowerName.endsWith(".jpeg") ||
      lowerName.endsWith(".png") ||
      lowerName.endsWith(".gif")
    ) {
      return IMAGE_FILE_ICON;
    }
    if (item.extension === "pdf" || lowerName.endsWith(".pdf")) {
      return PDF_FILE_ICON;
    }
    if (
      item.extension === "mp3" ||
      item.extension === "wav" ||
      item.extension === "ogg" ||
      item.extension === "m4a" ||
      lowerName.endsWith(".mp3") ||
      lowerName.endsWith(".wav") ||
      lowerName.endsWith(".ogg") ||
      lowerName.endsWith(".m4a")
    ) {
      return AUDIO_FILE_ICON;
    }
    if (
      item.extension === "mp4" ||
      item.extension === "avi" ||
      item.extension === "mov" ||
      item.extension === "wmv" ||
      lowerName.endsWith(".mp4") ||
      lowerName.endsWith(".avi") ||
      lowerName.endsWith(".mov") ||
      lowerName.endsWith(".wmv")
    ) {
      return VIDEO_FILE_ICON;
    }
    if (item.type === "folder") return FOLDER_ICON;
    if (item.type === "drive") return DRIVE_ICON;
    return FILE_ICON;
  };

  const renderCollapser = (groupId: string) => {
    const isCollapsed = collapsedGroups.has(groupId);
    return (
      <div
        className={`collapser ${isCollapsed ? "collapsed" : ""}`}
        onClick={() => toggleGroupCollapse(groupId)}
        role="button"
        aria-label="Toggle section"
      >
        <div className="collapser-circle">
          <img
            src="./assets/gui/icons/double-up.png"
            alt=""
            aria-hidden="true"
          />
        </div>
      </div>
    );
  };

  const handleMenuClick = (menuId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveMenu(activeMenu === menuId ? null : menuId);
    setActiveSubmenu(null);
  };

  // Find the current window ID for this FileExplorer instance
  const getCurrentWindowId = (): string | null => {
    const programType = rootPath === "mycomputer" ? "mycomputer" : "mydocuments";
    const currentWindow = windows.find(w => w.program === programType);
    return currentWindow?.id || null;
  };

  const handleClose = () => {
    const windowId = getCurrentWindowId();
    if (windowId) {
      closeWindow(windowId);
    }
    setActiveMenu(null);
    setActiveSubmenu(null);
  };

  const handleSubmenuHover = (submenuId: string) => {
    if (activeMenu) {
      setActiveSubmenu(submenuId);
    }
  };

  const handleItemClick = (item: FileSystemItem) => {
    // On mobile, if we recently handled this via touch, ignore the click event
    const touchHandledTime = touchHandledRef.current[item.id];
    if (touchHandledTime && Date.now() - touchHandledTime < TOUCH_HANDLED_TIMEOUT) {
      return;
    }
    setSelectedItem(item.id);
  };

  const handleItemDoubleClick = (item: FileSystemItem) => {
    // On mobile, if we recently handled this via touch, ignore the click event
    const touchHandledTime = touchHandledRef.current[item.id];
    if (touchHandledTime && Date.now() - touchHandledTime < TOUCH_HANDLED_TIMEOUT) {
      return;
    }
    
    // Check if trying to open CD drive - show error
    if (item.id === "cd" && item.type === "drive") {
      openWindow({
        program: "error-dialog",
        title: "E:\\",
        icon: "./assets/gui/icons/CD-RW.png",
        width: 320,
        height: 140,
        x: 140 + windows.length * 24,
        y: 80 + windows.length * 24,
        minimized: false,
        maximized: false,
        payload: {
          title: "E:\\",
          message: "E:\\ is not accessible.\n\nThe device is not ready.",
        },
        alwaysOnTop: true,
        hideFrame: true,
      });
      return;
    }
    
    if (item.type === "folder" || item.type === "drive") {
      const newPath = [...currentPath, item.id];
      setCurrentPath(newPath);

      const newHistory = pathHistory.slice(0, historyIndex + 1);
      newHistory.push(newPath);
      setPathHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
      setSelectedItem(null);
    } else if (item.type === "file") {
      handleFileOpen(item);
    }
  };

  const handleItemTouchStart = (
    event: React.TouchEvent<HTMLElement>,
    item: FileSystemItem
  ) => {
    const touch = event.touches[0];
    if (!touch) return;

    const now = Date.now();
    const lastTap = lastTapRef.current[item.id];

    // Check if this is a double-tap
    if (lastTap) {
      const timeDiff = now - lastTap.time;
      const xDiff = Math.abs(touch.clientX - lastTap.x);
      const yDiff = Math.abs(touch.clientY - lastTap.y);
      const distance = Math.sqrt(xDiff * xDiff + yDiff * yDiff);

      if (timeDiff < DOUBLE_TAP_DELAY && distance < DOUBLE_TAP_DISTANCE) {
        // Double-tap detected - open the item
        // Note: preventDefault is not called here to avoid errors with passive event listeners
        // on tablets. The functionality works correctly without it.
        event.stopPropagation();
        // Mark this item as handled via touch to prevent duplicate click events
        // We set this BEFORE calling handleItemDoubleClick so subsequent click events are blocked
        touchHandledRef.current[item.id] = Date.now();
        // Check if trying to open CD drive - show error
        if (item.id === "cd" && item.type === "drive") {
          openWindow({
            program: "error-dialog",
            title: "E:\\",
            icon: "./assets/gui/icons/CD-RW.png",
            width: 320,
            height: 140,
            x: 140 + windows.length * 24,
            y: 80 + windows.length * 24,
            minimized: false,
            maximized: false,
            payload: {
              title: "E:\\",
              message: "E:\\ is not accessible.\n\nThe device is not ready.",
            },
            alwaysOnTop: true,
            hideFrame: true,
          });
          // Reset to prevent triple-tap
          delete lastTapRef.current[item.id];
          // Clean up the touch handled flag after timeout
          setTimeout(() => {
            delete touchHandledRef.current[item.id];
          }, TOUCH_HANDLED_TIMEOUT);
          return;
        }
        // Execute the action (bypass the flag check by calling the logic directly)
        if (item.type === "folder" || item.type === "drive") {
          const newPath = [...currentPath, item.id];
          setCurrentPath(newPath);

          const newHistory = pathHistory.slice(0, historyIndex + 1);
          newHistory.push(newPath);
          setPathHistory(newHistory);
          setHistoryIndex(newHistory.length - 1);
          setSelectedItem(null);
        } else if (item.type === "file") {
          handleFileOpen(item);
        }
        // Reset to prevent triple-tap
        delete lastTapRef.current[item.id];
        // Clean up the touch handled flag after timeout
        setTimeout(() => {
          delete touchHandledRef.current[item.id];
        }, TOUCH_HANDLED_TIMEOUT);
        return;
      }
    }

    // Store this tap for potential double-tap
    lastTapRef.current[item.id] = {
      time: now,
      x: touch.clientX,
      y: touch.clientY,
    };

    // Clear the stored tap after the delay to prevent false positives
    setTimeout(() => {
      if (lastTapRef.current[item.id]?.time === now) {
        delete lastTapRef.current[item.id];
      }
    }, DOUBLE_TAP_DELAY);
  };

  const handleBack = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setCurrentPath(pathHistory[newIndex]);
      setSelectedItem(null);
    }
  };

  const handleForward = () => {
    if (historyIndex < pathHistory.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setCurrentPath(pathHistory[newIndex]);
      setSelectedItem(null);
    }
  };

  const handleUp = () => {
    if (currentPath.length > 1) {
      const newPath = currentPath.slice(0, -1);
      setCurrentPath(newPath);
      const newHistory = pathHistory.slice(0, historyIndex + 1);
      newHistory.push(newPath);
      setPathHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
      setSelectedItem(null);
    }
  };

  const toggleGroupCollapse = (groupId: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  };

  const getParentFolderInfo = (): { name: string; icon: string } => {
    if (currentPath.length <= 1) {
      return { name: rootName, icon: rootIcon }
    }
    
    const parentPath = currentPath.slice(0, -1)
    const parentId = parentPath[parentPath.length - 1]
    
    // If parent is the root
    if (parentPath.length === 1) {
      return { name: rootName, icon: rootIcon }
    }
    
    // Find the parent folder's info by looking it up in its parent's items
    const grandparentKey = parentPath[parentPath.length - 2]
    
    // Get items for the grandparent to find the parent item
    let grandparentItems: FileSystemItem[] = [];
    
    // Prefer dynamic items (Sanity) if we have them loaded
    if (sanityFolderItems[grandparentKey]) {
      grandparentItems = sanityFolderItems[grandparentKey];
    } else {
      const configItems = getDocumentsFolderItems(grandparentKey);
      if (configItems.length > 0) {
        grandparentItems = configItems;
      } else {
        grandparentItems = fileSystem[grandparentKey] || [];
      }
    }
    
    const parentItem = grandparentItems.find((item) => item.id === parentId)
    
    if (parentItem) {
      return {
        name: parentItem.name,
        icon: getItemIcon(parentItem)
      }
    }
    
    return { name: parentId, icon: FOLDER_ICON }
  }

  const getPathString = (): string => {
    const extractDriveLetter = (label: string, fallback: string) => {
      const match = label.match(/\(([A-Za-z]):\)/);
      if (match) {
        return match[1].toUpperCase();
      }
      return fallback.toUpperCase();
    };

    if (rootPath === "mycomputer" && currentPath.length > 1) {
      const driveId = currentPath[1];
      const driveItem = fileSystem[rootPath]?.find((item) => item.id === driveId);
      const driveLetter = driveItem
        ? extractDriveLetter(driveItem.name, driveId)
        : driveId.toUpperCase();

      const folderSegments: string[] = [];
      for (let i = 2; i < currentPath.length; i++) {
        const parentKey = currentPath[i - 1];
        const childId = currentPath[i];
        const parentItems = fileSystem[parentKey] || [];
        const childItem = parentItems.find((item) => item.id === childId);
        folderSegments.push(childItem?.name ?? childId);
      }

      const basePath = `${driveLetter}:`;
      return folderSegments.length ? `${basePath}/${folderSegments.join("/")}` : `${basePath}/`;
    }

    if (currentPath.length === 1) {
      return rootName;
    }

    const segments: string[] = [rootName];
    for (let i = 1; i < currentPath.length; i++) {
      const parentKey = currentPath[i - 1];
      const itemId = currentPath[i];
      const parentItems = fileSystem[parentKey] || [];
      const item = parentItems.find((item) => item.id === itemId);
      segments.push(item?.name ?? itemId);
    }
    return segments.join("/");
  };

  const currentItems = getCurrentItems();
  const currentPathString = getPathString();
  const selectedItemData = selectedItem
    ? currentItems.find((item) => item.id === selectedItem)
    : null;

  // Check if an item is a system folder or drive that should trigger the easter egg
  const isSystemFolderOrDrive = (item: FileSystemItem | null): boolean => {
    if (!item) return false;
    
    // Check if it's a drive
    if (item.type === "drive") {
      return true; // All drives (C:, D:, E:) are protected
    }
    
    // Check if it's a system folder by ID
    const systemFolderIds = [
      "c-windows",
      "c-programfiles",
      "windows-system32",
      "windows-system",
    ];
    
    if (systemFolderIds.includes(item.id)) {
      return true;
    }
    
    // Check if it's a system folder by name (case-insensitive)
    const systemFolderNames = [
      "windows",
      "program files",
      "system32",
      "system",
    ];
    
    const lowerName = item.name.toLowerCase();
    return systemFolderNames.some(name => lowerName === name);
  };

  const handleDelete = () => {
    if (!selectedItemData) return;
    
    // Check if trying to delete a system folder or drive
    if (isSystemFolderOrDrive(selectedItemData)) {
      // Show the easter egg!
      openWindow({
        program: "information-dialog",
        title: "Windows",
        icon: "./assets/gui/taskbar/welcome.webp",
        width: 480,
        height: 320,
        x: 140 + windows.length * 24,
        y: 80 + windows.length * 24,
        minimized: false,
        maximized: false,
        payload: {
          title: "Windows",
          message: "You cannot delete this folder. Deleting this folder could make your computer stop working properly.",
          gifSrc: "./assets/gifs/The Rock Shut Up GIF by WWE.gif",
        },
        alwaysOnTop: true,
        hideFrame: true,
      });
      return;
    }
    
    // Normal delete functionality would go here if implemented
  };

  const handleRename = () => {
    // Show the cat flip easter egg!
    openWindow({
      program: "information-dialog",
      title: "Windows",
      icon: "./assets/gui/taskbar/welcome.webp",
      width: 480,
      height: 320,
      x: 140 + windows.length * 24,
      y: 80 + windows.length * 24,
      minimized: false,
      maximized: false,
      payload: {
        title: "Windows",
        message: "yep that won't work, here's a cool cat backflip instead",
        gifSrc: "./assets/gifs/Cat Flip GIF.gif",
      },
      alwaysOnTop: true,
      hideFrame: true,
    });
  };

  const handleNewFolder = () => {
    // Show the cat flip easter egg!
    openWindow({
      program: "information-dialog",
      title: "Windows",
      icon: "./assets/gui/taskbar/welcome.webp",
      width: 480,
      height: 320,
      x: 140 + windows.length * 24,
      y: 80 + windows.length * 24,
      minimized: false,
      maximized: false,
      payload: {
        title: "Windows",
        message: "yep this won't work, here's a cool cat backflip instead",
        gifSrc: "./assets/gifs/Cat Flip GIF.gif",
      },
      alwaysOnTop: true,
      hideFrame: true,
    });
  };

  const isImageFile = (item: FileSystemItem) => {
    // Check fileType from Sanity first (for files without extensions in name)
    const itemWithType = item as typeof item & { fileType?: string };
    if (itemWithType.fileType === 'image') return true;
    
    const lower = item.name.toLowerCase();
    return (
      item.extension === "jpg" ||
      item.extension === "jpeg" ||
      item.extension === "png" ||
      item.extension === "gif" ||
      lower.endsWith(".jpg") ||
      lower.endsWith(".jpeg") ||
      lower.endsWith(".png") ||
      lower.endsWith(".gif")
    );
  };

  const isPDFFile = (item: FileSystemItem) => {
    // Check fileType from Sanity first (for files without extensions in name)
    const itemWithType = item as typeof item & { fileType?: string };
    if (itemWithType.fileType === 'pdf') return true;
    
    const lower = item.name.toLowerCase();
    return (
      item.extension === "pdf" ||
      lower.endsWith(".pdf")
    );
  };

  const isAudioFile = (item: FileSystemItem) => {
    // Check fileType from Sanity first (for files without extensions in name)
    const itemWithType = item as typeof item & { fileType?: string };
    if (itemWithType.fileType === 'audio') return true;
    
    const lower = item.name.toLowerCase();
    return (
      item.extension === "mp3" ||
      item.extension === "wav" ||
      item.extension === "ogg" ||
      item.extension === "m4a" ||
      lower.endsWith(".mp3") ||
      lower.endsWith(".wav") ||
      lower.endsWith(".ogg") ||
      lower.endsWith(".m4a")
    );
  };

  const isVideoFile = (item: FileSystemItem) => {
    // Check fileType from Sanity first (for files without extensions in name)
    const itemWithType = item as typeof item & { fileType?: string };
    if (itemWithType.fileType === 'video') return true;
    
    const lower = item.name.toLowerCase();
    return (
      item.extension === "mp4" ||
      item.extension === "avi" ||
      item.extension === "mov" ||
      item.extension === "wmv" ||
      lower.endsWith(".mp4") ||
      lower.endsWith(".avi") ||
      lower.endsWith(".mov") ||
      lower.endsWith(".wmv")
    );
  };

  const handleDesktopButtonClick = () => {
    // Minimize all open windows (show desktop) - same behavior as taskbar desktop button
    windows.forEach((window) => {
      if (!window.minimized) {
        minimizeWindow(window.id)
      }
    })
    // Also blur all windows
    blurAllWindows()
  }

  const handleMyComputerClick = () => {
    // If already at "mycomputer" root, do nothing
    if (rootPath === "mycomputer" && currentPath.length === 1 && currentPath[0] === "mycomputer") {
      return
    }
    
    // Find the current window (the one containing this FileExplorer)
    const currentWindow = windows.find(w => 
      (w.program === "mycomputer" && rootPath === "mycomputer") ||
      (w.program === "mydocuments" && rootPath === "mydocuments")
    )
    
    if (currentWindow) {
      // Navigate within the same window
      if (rootPath === "mycomputer") {
        // Already in mycomputer, just navigate to root
        setCurrentPath([rootPath])
        const newHistory = [[rootPath]]
        setPathHistory(newHistory)
        setHistoryIndex(0)
        setSelectedItem(null)
      } else {
        // Switch to mycomputer in the same window
        // Batch all updates together to ensure they apply before React re-renders
        updateWindowProperty(currentWindow.id, 'program', 'mycomputer')
        updateWindowProperty(currentWindow.id, 'title', "Shamlan's Computer")
        updateWindowProperty(currentWindow.id, 'icon', "./assets/gui/desktop/mycomputer.png")
        // Use setTimeout to ensure updates are processed before focusing
        setTimeout(() => {
          focusWindow(currentWindow.id)
        }, 0)
      }
    } else {
      // No current window found, open a new one
      openWindow({
        program: "mycomputer",
        title: "Shamlan's Computer",
        icon: "./assets/gui/desktop/mycomputer.png",
        width: 800,
        height: 600,
        x: 140 + windows.length * 24,
        y: 80 + windows.length * 24,
        minimized: false,
        maximized: isSmallScreen,
      })
    }
  }

  const handleMyDocumentsClick = () => {
    // If already at "mydocuments" root, do nothing
    if (rootPath === "mydocuments" && currentPath.length === 1 && currentPath[0] === "mydocuments") {
      return
    }
    
    // Find the current window (the one containing this FileExplorer)
    const currentWindow = windows.find(w => 
      (w.program === "mycomputer" && rootPath === "mycomputer") ||
      (w.program === "mydocuments" && rootPath === "mydocuments")
    )
    
    if (currentWindow) {
      // Navigate within the same window
      if (rootPath === "mydocuments") {
        // Already in mydocuments, just navigate to root
        setCurrentPath([rootPath])
        const newHistory = [[rootPath]]
        setPathHistory(newHistory)
        setHistoryIndex(0)
        setSelectedItem(null)
      } else {
        // Switch to mydocuments in the same window
        // Batch all updates together to ensure they apply before React re-renders
        updateWindowProperty(currentWindow.id, 'program', 'mydocuments')
        updateWindowProperty(currentWindow.id, 'title', "Shamlan's Documents")
        updateWindowProperty(currentWindow.id, 'icon', "./assets/gui/desktop/My Documents.png")
        // Use setTimeout to ensure updates are processed before focusing
        setTimeout(() => {
          focusWindow(currentWindow.id)
        }, 0)
      }
    } else {
      // No current window found, open a new one
      openWindow({
        program: "mydocuments",
        title: "Shamlan's Documents",
        icon: "./assets/gui/desktop/My Documents.png",
        width: 800,
        height: 600,
        x: 140 + windows.length * 24,
        y: 80 + windows.length * 24,
        minimized: false,
        maximized: isSmallScreen,
      })
    }
  }

  const handleFileOpen = (item: FileSystemItem) => {
    // Check screen width directly at the time of opening (more reliable than state)
    const isSmallScreenNow = globalThis.window.innerWidth < 450;
    const pathBase = currentPathString.endsWith("/")
      ? currentPathString.slice(0, -1)
      : currentPathString;

    if (isImageFile(item)) {
      const imageItems = currentItems.filter(isImageFile);
      const images = imageItems
        .map((img) => {
          const filePath = `${pathBase}/${img.name}`;
          // Prioritize content (fileUrl from Sanity) which always has the correct extension
          // Then try imageSrc, then fallback paths
          // Users don't need to specify extensions in the name field - fileUrl handles it
          let src = img.content || img.imageSrc;
          if (!src) {
            // Fallback: construct asset path based on extension
            const lowerName = img.name.toLowerCase();
            if (lowerName.endsWith('.gif')) {
              src = `/assets/gifs/${img.name}`;
            } else if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg') || lowerName.endsWith('.png')) {
              src = `/assets/images/${img.name}`;
            } else {
              // Last resort: use filePath (might not work but better than nothing)
              src = filePath;
            }
          }
          return {
            name: img.name,
            src: src,
            filePath: filePath,
          };
        })
        .filter((img) => img.src);

      const currentIndex = imageItems.findIndex((img) => img.id === item.id);

      openWindow({
        program: "imageviewer",
        title: `${item.name} - Windows Picture and Fax Viewer`,
        icon: IMAGE_FILE_ICON,
        width: 720,
        height: 540,
        x: 140 + windows.length * 24,
        y: 80 + windows.length * 24,
        minimized: false,
        maximized: isSmallScreenNow,
        payload: {
          images,
          currentIndex: currentIndex >= 0 ? currentIndex : 0,
        },
      });
    } else if (item.extension === "txt" || item.name.toLowerCase().endsWith(".txt") || (item as typeof item & { fileType?: string }).fileType === "text") {
      const payload: NotepadPayload = {
        fileName: item.name,
        content: item.content ?? "",
        filePath: `${pathBase}/${item.name}`,
      };

      openWindow({
        program: "notepad",
        title: `${item.name} - Notepad`,
        icon: NOTEPAD_ICON,
        width: 640,
        height: 520,
        x: 140 + windows.length * 24,
        y: 80 + windows.length * 24,
        minimized: false,
        maximized: isSmallScreenNow,
        payload,
      });
    } else if (isPDFFile(item)) {
      // content is fileUrl from Sanity which always has the correct extension
      // Users don't need to specify extensions in the name field - fileUrl handles it
      const pdfPath = item.content || `/assets/pdfs/${item.name}`;
      const pdfPayload: PDFReaderPayload = {
        pdfPath: pdfPath as string,
        fileName: item.name,
      };

      openWindow({
        program: "pdfreader",
        title: `${item.name} - PDF Reader`,
        icon: PDF_FILE_ICON,
        width: 800,
        height: 600,
        x: 140 + windows.length * 24,
        y: 80 + windows.length * 24,
        minimized: false,
        maximized: isSmallScreenNow,
        payload: pdfPayload,
      });
    } else if (isAudioFile(item) || isVideoFile(item)) {
      // Collect all audio/video files from the current folder
      const mediaFiles = currentItems.filter(
        (fileItem) => isAudioFile(fileItem) || isVideoFile(fileItem)
      );
      
      // Find the index of the clicked file in the playlist
      const clickedIndex = mediaFiles.findIndex((file) => file.id === item.id);
      const startIndex = clickedIndex >= 0 ? clickedIndex : 0;
      
      // Create playlist items from all media files in the folder
      const playlistItems = mediaFiles.map((fileItem) => {
        // content is fileUrl from Sanity which always has the correct extension
        // Users don't need to specify extensions in the name field - fileUrl handles it
        const filePath = fileItem.content || 
          (isAudioFile(fileItem) ? `/assets/audio/${fileItem.name}` : `/assets/videos/${fileItem.name}`);
        // Get cover art from fileItem if available (for Sanity files)
        // FileSystemItem may have coverArt property added by fetchSanityFiles
        const fileItemWithCoverArt = fileItem as typeof fileItem & { coverArt?: string };
        return {
          name: fileItem.name,
          src: filePath as string,
          type: isAudioFile(fileItem) ? 'audio' : 'video',
          coverArt: fileItemWithCoverArt.coverArt,
        };
      });
      
      openWindow({
        program: "wmp",
        title: `${item.name} - Windows Media Player`,
        icon: WMP_ICON,
        width: 640,
        height: 500,
        x: 140 + windows.length * 24,
        y: 80 + windows.length * 24,
        minimized: false,
        maximized: isSmallScreenNow,
        payload: {
          playlist: playlistItems,
          startIndex: startIndex,
        },
      });
    }
  };
  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < pathHistory.length - 1;
  const canGoUp = currentPath.length > 1;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Close any open navbar menu/submenu when clicking outside the menu bar
      if (
        activeMenu &&
        menuBarRef.current &&
        !menuBarRef.current.contains(event.target as Node)
      ) {
        setActiveMenu(null);
        setActiveSubmenu(null);
      }
      // Close the view picker when clicking outside it
      if (
        showViewPicker &&
        viewPickerRef.current &&
        !viewPickerRef.current.contains(event.target as Node)
      ) {
        setShowViewPicker(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [activeMenu, showViewPicker]);

  return (
    <div className="file-explorer">
      <appnavigation className="rich">
        <ul className="appmenus" ref={menuBarRef}>
          <li onClick={(e) => handleMenuClick("file", e)}>
            File
            <ul className={`submenu ${activeMenu === "file" ? "visible" : ""}`}>
              <li
                className="submenuholder disabled"
                onMouseEnter={() => handleSubmenuHover("new")}
              >
                <span>New</span>
                <ul
                  className={`submenu ${
                    activeSubmenu === "new" ? "visible" : ""
                  }`}
                >
                  <li 
                    data-action="new-folder" 
                    onClick={handleNewFolder}
                    style={{ cursor: "pointer" }}
                  >
                    <span>Folder</span>
                  </li>
                  <li data-action="new-txt" className="disabled">
                    <span>Text Document</span>
                  </li>
                  <li data-action="new-bmp" className="disabled">
                    <span>Bitmap Image</span>
                  </li>
                  <li className="divider"></li>
                  <li data-action="upload-computer" className="disabled">
                    <span>Upload from Computer...</span>
                  </li>
                </ul>
              </li>
              <li
                data-action="create-shortcut"
                className="disabled"
              >
                <span>Create Shortcut</span>
              </li>
              <li
                data-action="delete-selected"
                className={selectedItem ? "" : "disabled"}
                onClick={selectedItem ? handleDelete : undefined}
              >
                <span>Delete</span>
              </li>
              <li
                data-action="rename-selected"
                className={selectedItem ? "" : "disabled"}
                onClick={selectedItem ? handleRename : undefined}
              >
                <span>Rename</span>
              </li>
              <li
                data-action="properties-selected"
                className="disabled"
              >
                <span>Properties</span>
              </li>
              <li className="divider"></li>
              <li onClick={handleClose}>
                <span>Close</span>
              </li>
            </ul>
          </li>
          <li onClick={(e) => handleMenuClick("edit", e)}>
            Edit
            <ul className={`submenu ${activeMenu === "edit" ? "visible" : ""}`}>
              <li
                data-action="undo"
                className="disabled"
              >
                <span>Undo</span>
              </li>
              <li className="divider"></li>
              <li
                data-action="cut-selected"
                className="disabled"
              >
                <span>Cut</span>
              </li>
              <li
                data-action="copy-selected"
                className="disabled"
              >
                <span>Copy</span>
              </li>
              <li
                data-action="paste-clipboard"
                className="disabled"
              >
                <span>Paste</span>
              </li>
              <li
                data-action="paste-shortcut"
                className="disabled"
              >
                <span>Paste Shortcut</span>
              </li>
              <li className="divider"></li>
              <li data-action="select-all" className="disabled">
                <span>Select All</span>
              </li>
            </ul>
          </li>
          <li onClick={(e) => handleMenuClick("view", e)}>
            View
            <ul className={`submenu ${activeMenu === "view" ? "visible" : ""}`}>
              <li
                className="submenuholder disabled"
              >
                <span>Toolbars</span>
                <ul className="submenu">
                  <li className="disabled">
                    <span>Standard Buttons</span>
                  </li>
                  <li className="disabled">
                    <span>Address Bar</span>
                  </li>
                  <li className="disabled">
                    <span>Links</span>
                  </li>
                </ul>
              </li>
              <li
                className="disabled"
              >
                <span>Status Bar</span>
              </li>
              <li
                className="submenuholder disabled"
              >
                <span>Explorer Bar</span>
                <ul className="submenu">
                  <li
                    className="disabled"
                  >
                    <span>Search</span>
                  </li>
                  <li
                    className="disabled"
                  >
                    <span>Favorites</span>
                  </li>
                  <li
                    className="disabled"
                  >
                    <span>History</span>
                  </li>
                  <li
                    className="disabled"
                  >
                    <span>Folders</span>
                  </li>
                </ul>
              </li>
              <li className="divider"></li>
              <li
                data-action="view:thumbview"
                className="disabled"
              >
                <span>Thumbnails</span>
              </li>
              <li
                data-action="view:tileview"
                className="disabled"
              >
                <span>Tiles</span>
              </li>
              <li
                data-action="view:iconview"
                className="disabled"
              >
                <span>Icons</span>
              </li>
              <li
                data-action="view:listview"
                className="disabled"
              >
                <span>List</span>
              </li>
              <li className="divider"></li>
              <li
                className="submenuholder disabled"
              >
                <span>Arrange Icons by</span>
              </li>
              <li className="divider"></li>
              <li
                data-action="refresh-view"
                className="disabled"
              >
                <span>Refresh</span>
              </li>
            </ul>
          </li>
          <li onClick={(e) => handleMenuClick("favorites", e)}>
            Favorites
            <ul
              className={`submenu ${
                activeMenu === "favorites" ? "visible" : ""
              }`}
            >
              <li
                className="disabled"
              >
                <span>Add to Favorites...</span>
              </li>
              <li
                className="disabled"
              >
                <span>Organize Favorites...</span>
              </li>
            </ul>
          </li>
          <li onClick={(e) => handleMenuClick("tools", e)}>
            Tools
            <ul
              className={`submenu ${activeMenu === "tools" ? "visible" : ""}`}
            >
              <li
                className="disabled"
              >
                <span>Map Network Drive...</span>
              </li>
              <li
                className="disabled"
              >
                <span>Disconnect Network Drive...</span>
              </li>
              <li className="divider"></li>
              <li className="disabled">
                <span>Folder Options...</span>
              </li>
            </ul>
          </li>
          <li onClick={(e) => handleMenuClick("help", e)}>
            Help
            <ul className={`submenu ${activeMenu === "help" ? "visible" : ""}`}>
              <li className="disabled">
                <span>Help and About Center</span>
              </li>
              <li className="divider"></li>
              <li
                className="disabled"
              >
                <span>About Windows Explorer</span>
              </li>
            </ul>
          </li>
        </ul>
        <div className="navflag"></div>
        <ul className="navbuttons">
          <li
            className={canGoBack ? "" : "disabled"}
            onClick={canGoBack ? handleBack : undefined}
            title="Back"
          >
            <img
              src="./assets/gui/icons/Back.png"
              alt="Back"
            />
            Back
            <pointer>▼</pointer>
          </li>
          <li
            className={canGoForward ? "" : "disabled"}
            onClick={canGoForward ? handleForward : undefined}
            title="Forward"
          >
            <img
              src="./assets/gui/icons/Forward.png"
              alt="Forward"
            />
            <pointer>▼</pointer>
          </li>
          <li
            className={canGoUp ? "" : "disabled"}
            onClick={canGoUp ? handleUp : undefined}
            title="Up"
          >
            <img
              src="./assets/gui/icons/Up.png"
              alt="Up"
            />
            
          </li>
          <li className="divider"></li>
          <li
            className="disabled"
            title="Search"
          >
            <img
              src="./assets/gui/icons/Search.png"
              alt="Search"
            />
            Search
          </li>
          <li
            className="disabled"
            title="Folders"
          >
            <img
              src="./assets/gui/icons/Folder View.png"
              alt="Folders"
            />
            Folders
          </li>
          <li className="divider"></li>
          <li
            className={rootPath === "mycomputer" ? "disabled" : ""}
            onClick={rootPath === "mycomputer" ? undefined : () => setShowViewPicker(!showViewPicker)}
            style={{ position: "relative" }}
            title="Views"
          >
            <img
              src="./assets/gui/icons/Icon View.png"
              alt="Views"
            />
            <pointer>▼</pointer>
            {showViewPicker && rootPath !== "mycomputer" && (
              <xp-popup className="viewpicker" ref={viewPickerRef}>
                <ul>
                  <li
                    id="thumbview"
                    className={`${viewMode === "thumbview" ? "activeView" : ""} ${rootPath === "mycomputer" ? "disabled" : ""}`}
                    onClick={rootPath === "mycomputer" ? undefined : () => {
                      setViewMode("thumbview");
                      setShowViewPicker(false);
                    }}
                  >
                    <span>{viewMode === "thumbview" ? "•" : ""}</span>Thumbnails
                  </li>
                  <li
                    id="tileview"
                    className={`${viewMode === "tileview" ? "activeView" : ""} ${rootPath === "mycomputer" ? "disabled" : ""}`}
                    onClick={rootPath === "mycomputer" ? undefined : () => {
                      setViewMode("tileview");
                      setShowViewPicker(false);
                    }}
                  >
                    <span>{viewMode === "tileview" ? "•" : ""}</span>Tiles
                  </li>
                  <li
                    id="iconview"
                    className={`${viewMode === "iconview" ? "activeView" : ""} ${rootPath === "mycomputer" ? "disabled" : ""}`}
                    onClick={rootPath === "mycomputer" ? undefined : () => {
                      setViewMode("iconview");
                      setShowViewPicker(false);
                    }}
                  >
                    <span>{viewMode === "iconview" ? "•" : ""}</span>Icons
                  </li>
                  <li
                    id="listview"
                    className={`${viewMode === "listview" ? "activeView" : ""} ${rootPath === "mycomputer" ? "disabled" : ""}`}
                    onClick={rootPath === "mycomputer" ? undefined : () => {
                      setViewMode("listview");
                      setShowViewPicker(false);
                    }}
                  >
                    <span>{viewMode === "listview" ? "•" : ""}</span>List
                  </li>
                </ul>
              </xp-popup>
            )}
          </li>
        </ul>
        <ul className="addressbar">
          <li>Address</li>
          <li className="explorer-addressbar-combo-holder">
            <combobox id="explorer-addressbar-combo">
              <img src={rootIcon} alt={rootName} />
              <span id="explorer-addressbar-text">{currentPathString}</span>
            </combobox>
          </li>
          <li id="explorer-go-btn" style={{ cursor: "pointer" }}>
            <img
              src="./assets/gui/icons/Go.png"
              alt="Go"
            />
            Go
          </li>
        </ul>
      </appnavigation>

      <div className="explorer-content-wrapper">
        {!isSmallScreen && (
          <sidebarcontents>
            <div className="sidebargroup">
            <div className="groupheader">
              <span>File and Folder Tasks</span>
              {renderCollapser("tasks")}
            </div>
            {!collapsedGroups.has("tasks") && (
              <ul>
                <li 
                  id="sidebar-newfolder"
                  onClick={handleNewFolder}
                  style={{ cursor: "pointer" }}
                >
                  <img
                    src="./assets/gui/icons/New Folder.png"
                    alt="New Folder"
                  />
                  Make a new folder
                </li>
                <li
                  id="sidebar-renameitem"
                  className={selectedItem ? "" : "disabled"}
                  onClick={selectedItem ? handleRename : undefined}
                  style={selectedItem ? { cursor: "pointer" } : undefined}
                >
                  <img src="./assets/gui/icons/Rename.png" alt="Rename" />
                  Rename this selection
                </li>
                <li
                  id="sidebar-deleteitem"
                  className={selectedItem ? "" : "disabled"}
                  onClick={selectedItem ? handleDelete : undefined}
                  style={selectedItem ? { cursor: "pointer" } : undefined}
                >
                  <img src="./assets/gui/icons/Delete.png" alt="Delete" />
                  Delete this selection
                </li>
              </ul>
            )}
          </div>
          <div className="sidebargroup">
            <div className="groupheader">
              <span>Other Places</span>
              {renderCollapser("places")}
            </div>
            {!collapsedGroups.has("places") && (
              <ul>
                <li 
                  id="sidebar-desktop"
                  onClick={handleDesktopButtonClick}
                  style={{ cursor: 'pointer' }}
                >
                  <img
                    src="./assets/gui/taskbar/Desktop.png"
                    alt="Desktop"
                  />
                  Desktop
                </li>
                <li 
                  id="sidebar-mydocuments"
                  onClick={handleMyDocumentsClick}
                  style={{ cursor: 'pointer' }}
                >
                  <img
                    src="./assets/gui/desktop/My Documents.png"
                    alt="My Documents"
                  />
                  My Documents
                </li>
                <li 
                  id="sidebar-mycomputer"
                  onClick={handleMyComputerClick}
                  style={{ cursor: 'pointer' }}
                >
                  <img
                    src="./assets/gui/desktop/mycomputer.png"
                    alt="My Computer"
                  />
                  My Computer
                </li>
                {currentPath.length > 1 && (() => {
                  const parentInfo = getParentFolderInfo();
                  return (
                    <li 
                      id="sidebar-parentfolder"
                      onClick={handleUp}
                      style={{ cursor: 'pointer' }}
                    >
                      <img
                        src={parentInfo.icon}
                        alt={parentInfo.name}
                      />
                      <path>{parentInfo.name}</path>
                    </li>
                  );
                })()}
              </ul>
            )}
          </div>
          <div
            className={`sidebargroup details ${
              collapsedGroups.has("details") ? "collapsed" : ""
            }`}
          >
            <div className="groupheader">
              <span>Details</span>
              {renderCollapser("details")}
            </div>
            {!collapsedGroups.has("details") && (
              <ul id="sidebar-details-list">
                <li className="name">
                  {selectedItemData?.name || "No item selected"}
                </li>
                <li className="type">{selectedItemData?.type || ""}</li>
                <li className="modified">{selectedItemData?.modified || ""}</li>
              </ul>
            )}
          </div>
          </sidebarcontents>
        )}

        <fscontents className={`fscontents ${viewMode}`}>
          <items>
            {currentItems.map((item) => (
              <fsicon
                key={item.id}
                draggable="true"
                data-item-type={item.type}
                className={selectedItem === item.id ? "selected" : ""}
                onClick={() => handleItemClick(item)}
                onDoubleClick={() => handleItemDoubleClick(item)}
                onTouchStart={(e) => handleItemTouchStart(e, item)}
              >
                <icon>
                  <img src={getItemIcon(item)} alt={item.name} />
                </icon>
                <icontitle>{item.name}</icontitle>
              </fsicon>
            ))}
          </items>
        </fscontents>
      </div>

      {/* <statusbar>
        <span>
          {currentItems.length} object{currentItems.length !== 1 ? "s" : ""}
        </span>
        {selectedItemData && <span>{selectedItemData.name}</span>}
      </statusbar> */}
    </div>
  );
}
