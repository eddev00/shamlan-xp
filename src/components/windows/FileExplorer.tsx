import { useState, useRef, useEffect } from "react";
import { useWindows } from "../../contexts/WindowContext";
import type { NotepadPayload } from "./Notepad";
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
  const DRIVE_ICON = "./assets/gui/icons/Local Disk.png";
  const CD_ICON = "./assets/gui/icons/CD-RW.png";
  const NOTEPAD_ICON = "./assets/gui/icons/Notepad.png";
  const { openWindow, windows } = useWindows();
  const [currentPath, setCurrentPath] = useState<string[]>(
    initialPath ? [initialPath] : [rootPath]
  );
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

  const menuRefs = useRef<Record<string, HTMLUListElement | null>>({});
  const viewPickerRef = useRef<HTMLDivElement | null>(null);

  // File system data
  const fileSystem: Record<string, FileSystemItem[]> = {
    [rootPath]:
      rootPath === "mycomputer"
        ? [
            { id: "c", name: "Local Disk (C:)", type: "drive", icon: DRIVE_ICON },
            { id: "d", name: "Local Disk (D:)", type: "drive", icon: DRIVE_ICON },
            { id: "cd", name: "CD Drive (E:)", type: "drive", icon: CD_ICON },
          ]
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
    mydocuments: [
      { id: "music", name: "My Music", type: "folder", icon: MY_MUSIC_ICON },
      { id: "pictures", name: "My Pictures", type: "folder", icon: MY_PICTURES_ICON },
      { id: "videos", name: "My Videos", type: "folder", icon: MY_VIDEOS_ICON },
      {
        id: "welcome-note",
        name: "Welcome.txt",
        type: "file",
        icon: TEXT_FILE_ICON,
        extension: "txt",
        size: "4 KB",
        modified: "11/24/2025 1:00 PM",
        content:
          "Welcome to the XP replica!\n\nDouble-click any text document to open it in Notepad.\nFeel free to edit this file and play around.",
      },
      {
        id: "todo-note",
        name: "Todo.txt",
        type: "file",
        icon: TEXT_FILE_ICON,
        extension: "txt",
        size: "1 KB",
        modified: "11/18/2025 9:42 AM",
        content: "- Finish the retro desktop polish\n- Ship the Notepad experience\n- Celebrate 🎉",
      },
    ],
    c: [
      { id: "c-windows", name: "Windows", type: "folder", icon: FOLDER_ICON },
      { id: "c-programfiles", name: "Program Files", type: "folder", icon: FOLDER_ICON },
      { id: "c-documents", name: "Documents and Settings", type: "folder", icon: FOLDER_ICON },
    ],
    d: [
      { id: "d-folder1", name: "Folder 1", type: "folder", icon: FOLDER_ICON },
      { id: "d-folder2", name: "Folder 2", type: "folder", icon: FOLDER_ICON },
    ],
    music: [],
    pictures: [],
    videos: [],
  };

  const getCurrentItems = (): FileSystemItem[] => {
    const currentLocation = currentPath[currentPath.length - 1];
    return fileSystem[currentLocation] || [];
  };

  const getItemIcon = (item: FileSystemItem) => {
    if (item.icon) return item.icon;
    if (item.extension === "txt" || item.name.toLowerCase().endsWith(".txt")) {
      return TEXT_FILE_ICON;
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

  const handleSubmenuHover = (submenuId: string) => {
    if (activeMenu) {
      setActiveSubmenu(submenuId);
    }
  };

  const handleMenuOptionClick = (action?: string) => {
    setActiveMenu(null);
    setActiveSubmenu(null);
    if (action === "refresh-view") {
      // Refresh view
    } else if (action?.startsWith("view:")) {
      const view = action.split(":")[1] as typeof viewMode;
      setViewMode(view);
    }
  };

  const handleItemClick = (item: FileSystemItem) => {
    setSelectedItem(item.id);
  };

  const handleItemDoubleClick = (item: FileSystemItem) => {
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
  const handleFileOpen = (item: FileSystemItem) => {
    if (item.extension === "txt" || item.name.toLowerCase().endsWith(".txt")) {
      const pathBase = currentPathString.endsWith("/")
        ? currentPathString.slice(0, -1)
        : currentPathString;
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
        maximized: false,
        payload,
      });
    }
  };
  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < pathHistory.length - 1;
  const canGoUp = currentPath.length > 1;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        activeMenu &&
        menuRefs.current[activeMenu] &&
        !menuRefs.current[activeMenu]?.contains(event.target as Node)
      ) {
        setActiveMenu(null);
        setActiveSubmenu(null);
      }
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
        <ul className="appmenus">
          <li onClick={(e) => handleMenuClick("file", e)}>
            File
            <ul className={`submenu ${activeMenu === "file" ? "visible" : ""}`}>
              <li
                className="submenuholder"
                onMouseEnter={() => handleSubmenuHover("new")}
              >
                <span>New</span>
                <ul
                  className={`submenu ${
                    activeSubmenu === "new" ? "visible" : ""
                  }`}
                >
                  <li data-action="new-folder">
                    <span>Folder</span>
                  </li>
                  <li data-action="new-txt">
                    <span>Text Document</span>
                  </li>
                  <li data-action="new-bmp">
                    <span>Bitmap Image</span>
                  </li>
                  <li className="divider"></li>
                  <li data-action="upload-computer">
                    <span>Upload from Computer...</span>
                  </li>
                </ul>
              </li>
              <li data-action="create-shortcut" className="disabled">
                <span>Create Shortcut</span>
              </li>
              <li data-action="delete-selected" className="disabled">
                <span>Delete</span>
              </li>
              <li data-action="rename-selected" className="disabled">
                <span>Rename</span>
              </li>
              <li data-action="properties-selected" className="disabled">
                <span>Properties</span>
              </li>
              <li className="divider"></li>
              <li>
                <span>Close</span>
              </li>
            </ul>
          </li>
          <li onClick={(e) => handleMenuClick("edit", e)}>
            Edit
            <ul className={`submenu ${activeMenu === "edit" ? "visible" : ""}`}>
              <li data-action="undo" className="disabled">
                <span>Undo</span>
              </li>
              <li className="divider"></li>
              <li data-action="cut-selected" className="disabled">
                <span>Cut</span>
              </li>
              <li data-action="copy-selected" className="disabled">
                <span>Copy</span>
              </li>
              <li data-action="paste-clipboard" className="disabled">
                <span>Paste</span>
              </li>
              <li data-action="paste-shortcut" className="disabled">
                <span>Paste Shortcut</span>
              </li>
              <li className="divider"></li>
              <li data-action="select-all">
                <span>Select All</span>
              </li>
            </ul>
          </li>
          <li onClick={(e) => handleMenuClick("view", e)}>
            View
            <ul className={`submenu ${activeMenu === "view" ? "visible" : ""}`}>
              <li className="submenuholder disabled">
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
              <li className="disabled">
                <span>Status Bar</span>
              </li>
              <li className="submenuholder disabled">
                <span>Explorer Bar</span>
                <ul className="submenu">
                  <li className="disabled">
                    <span>Search</span>
                  </li>
                  <li className="disabled">
                    <span>Favorites</span>
                  </li>
                  <li className="disabled">
                    <span>History</span>
                  </li>
                  <li className="disabled">
                    <span>Folders</span>
                  </li>
                </ul>
              </li>
              <li className="divider"></li>
              <li
                data-action="view:thumbview"
                className={rootPath === "mycomputer" ? "disabled" : ""}
                onClick={rootPath === "mycomputer" ? undefined : () => handleMenuOptionClick("view:thumbview")}
              >
                <span>Thumbnails</span>
              </li>
              <li
                data-action="view:tileview"
                className={rootPath === "mycomputer" ? "disabled" : ""}
                onClick={rootPath === "mycomputer" ? undefined : () => handleMenuOptionClick("view:tileview")}
              >
                <span>Tiles</span>
              </li>
              <li
                data-action="view:iconview"
                className={rootPath === "mycomputer" ? "disabled" : ""}
                onClick={rootPath === "mycomputer" ? undefined : () => handleMenuOptionClick("view:iconview")}
              >
                <span>Icons</span>
              </li>
              <li
                data-action="view:listview"
                className={rootPath === "mycomputer" ? "disabled" : ""}
                onClick={rootPath === "mycomputer" ? undefined : () => handleMenuOptionClick("view:listview")}
              >
                <span>List</span>
              </li>
              <li className="divider"></li>
              <li className="submenuholder disabled">
                <span>Arrange Icons by</span>
              </li>
              <li className="divider"></li>
              <li
                data-action="refresh-view"
                className={rootPath === "mycomputer" ? "disabled" : ""}
                onClick={rootPath === "mycomputer" ? undefined : () => handleMenuOptionClick("refresh-view")}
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
              <li className="disabled">
                <span>Add to Favorites...</span>
              </li>
              <li className="disabled">
                <span>Organize Favorites...</span>
              </li>
            </ul>
          </li>
          <li onClick={(e) => handleMenuClick("tools", e)}>
            Tools
            <ul
              className={`submenu ${activeMenu === "tools" ? "visible" : ""}`}
            >
              <li className="disabled">
                <span>Map Network Drive...</span>
              </li>
              <li className="disabled">
                <span>Disconnect Network Drive...</span>
              </li>
              <li className="divider"></li>
              <li>
                <span>Folder Options...</span>
              </li>
            </ul>
          </li>
          <li onClick={(e) => handleMenuClick("help", e)}>
            Help
            <ul className={`submenu ${activeMenu === "help" ? "visible" : ""}`}>
              <li>
                <span>Help and About Center</span>
              </li>
              <li className="divider"></li>
              <li className="disabled">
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
          <li className="disabled" title="Search">
            <img
              src="./assets/gui/icons/Search.png"
              alt="Search"
            />
            Search
          </li>
          <li className="disabled" title="Folders">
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
        <sidebarcontents>
          <div className="sidebargroup">
            <div className="groupheader">
              <span>File and Folder Tasks</span>
              {renderCollapser("tasks")}
            </div>
            {!collapsedGroups.has("tasks") && (
              <ul>
                <li id="sidebar-newfolder">
                  <img
                    src="./assets/gui/icons/New Folder.png"
                    alt="New Folder"
                  />
                  Make a new folder
                </li>
                <li
                  id="sidebar-renameitem"
                  className={selectedItem ? "" : "disabled"}
                >
                  <img src="./assets/gui/icons/Rename.png" alt="Rename" />
                  Rename this selection
                </li>
                <li
                  id="sidebar-deleteitem"
                  className={selectedItem ? "" : "disabled"}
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
                <li id="sidebar-desktop">
                  <img
                    src="./assets/gui/taskbar/Desktop.png"
                    alt="Desktop"
                  />
                  Desktop
                </li>
                <li id="sidebar-mydocuments">
                  <img
                    src="./assets/gui/desktop/My Documents.png"
                    alt="My Documents"
                  />
                  My Documents
                </li>
                <li id="sidebar-mycomputer">
                  <img
                    src="./assets/gui/desktop/mycomputer.png"
                    alt="My Computer"
                  />
                  My Computer
                </li>
                {currentPath.length > 1 && (
                  <li id="sidebar-parentfolder">
                    <img
                      src="./assets/gui/desktop/mycomputer.png"
                      alt="Parent Folder"
                    />
                    <path>Parent Folder</path>
                  </li>
                )}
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
