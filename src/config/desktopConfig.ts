/**
 * Desktop Configuration
 * 
 * Configure what appears on the desktop:
 * - Main apps (always shown, cannot be removed)
 * - Additional apps (selectable from available apps)
 * - Files (text files, songs, videos)
 * 
 * Files are now managed through Sanity CMS.
 * Use the admin panel at /admin to manage files.
 */

// Main apps - these are always shown on the desktop
export const MAIN_APPS = [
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
    label: 'Internet Explorer',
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
] as const

// Available apps that can be added to desktop
export const AVAILABLE_APPS = [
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
    name: 'cmd',
    label: 'Command Prompt',
    alt: 'Command Prompt',
    image: './assets/gui/icons/Command Prompt.webp',
  },
] as const

// Icon paths for file types
const TEXT_FILE_ICON = './assets/gui/icons/Generic Text Document.png'
const AUDIO_FILE_ICON = './assets/gui/icons/Generic Audio.png'
const VIDEO_FILE_ICON = './assets/gui/icons/video-file.webp'
const IMAGE_FILE_ICON = './assets/gui/icons/JPG.png'
const PDF_FILE_ICON = './assets/gui/icons/pdf-file.webp'

export type DesktopFileType = 'text' | 'audio' | 'video' | 'image' | 'pdf'

export type DesktopFile = {
  id: string
  name: string
  type: DesktopFileType
  path: string
  icon?: string
  // For text files
  content?: string
  // For images
  imageSrc?: string
  // Sanity file URL
  fileUrl?: string
  // Folder location (from Sanity)
  folder?: string
}

export type DesktopApp = {
  name: string
  label: string
  alt: string
  image: string
}

export type DesktopConfig = {
  additionalApps: string[] // Array of app names from AVAILABLE_APPS
  files: DesktopFile[]
}

/**
 * Default desktop configuration (fallback)
 * 
 * This is now managed through Sanity CMS.
 * Files are fetched from Sanity at runtime.
 * 
 * To manage files, use the admin panel at /admin
 */
export const desktopConfig: DesktopConfig = {
  // Additional apps to show on desktop (from AVAILABLE_APPS)
  // Managed through Sanity CMS
  additionalApps: [],

  // Files to show on desktop
  // Managed through Sanity CMS
  files: [],
}

// Store for runtime config from Sanity
let runtimeConfig: DesktopConfig | null = null

/**
 * Initialize desktop config from Sanity
 * Call this on app startup
 */
export async function initializeDesktopConfig(): Promise<void> {
  try {
    const { fetchDesktopConfig } = await import('../services/sanityService')
    runtimeConfig = await fetchDesktopConfig()
  } catch (error) {
    // console.error('Failed to initialize desktop config from Sanity:', error)
    // Fallback to default config
    runtimeConfig = desktopConfig
  }
}

/**
 * Get current desktop config (from Sanity or fallback)
 */
export function getDesktopConfig(): DesktopConfig {
  return runtimeConfig || desktopConfig
}

/**
 * Update desktop config (for runtime updates)
 */
export function updateDesktopConfig(config: DesktopConfig): void {
  runtimeConfig = config
}

export type DesktopIcon = {
  name: string
  label: string
  alt: string
  image: string
  isMainApp: boolean
  isFile: boolean
  fileData?: DesktopFile
}

/**
 * Get all desktop icons (main apps + additional apps + files)
 * Uses config from Sanity if available
 */
export function getDesktopIcons(): DesktopIcon[] {
  const config = getDesktopConfig()
  
  const mainApps: DesktopIcon[] = MAIN_APPS.map(app => ({
    ...app,
    isMainApp: true,
    isFile: false,
  }))

  const additionalApps: DesktopIcon[] = config.additionalApps
    .map(appName => {
      const app = AVAILABLE_APPS.find(a => a.name === appName)
      if (!app) return null
      return { ...app, isMainApp: false, isFile: false } as DesktopIcon
    })
    .filter((app): app is DesktopIcon => app !== null)

  const fileIcons: DesktopIcon[] = config.files.map(file => ({
    name: file.id,
    label: file.name,
    alt: file.name,
    image: file.icon || getDefaultFileIcon(file.type),
    isMainApp: false,
    isFile: true,
    fileData: file,
  }))

  return [...mainApps, ...additionalApps, ...fileIcons]
}

/**
 * Get default icon for file type
 */
function getDefaultFileIcon(type: DesktopFileType): string {
  switch (type) {
    case 'text':
      return TEXT_FILE_ICON
    case 'audio':
      return AUDIO_FILE_ICON
    case 'video':
      return VIDEO_FILE_ICON
    case 'image':
      return IMAGE_FILE_ICON
    case 'pdf':
      return PDF_FILE_ICON
    default:
      return './assets/gui/icons/Generic Document.png'
  }
}

