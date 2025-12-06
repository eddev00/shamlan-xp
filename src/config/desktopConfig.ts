/**
 * Desktop Configuration
 * 
 * Configure what appears on the desktop:
 * - Main apps (always shown, cannot be removed)
 * - Additional apps (selectable from available apps)
 * - Files (text files, songs, videos)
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
const VIDEO_FILE_ICON = './assets/gui/icons/Generic Video.png'
const IMAGE_FILE_ICON = './assets/gui/icons/JPG.png'

export type DesktopFileType = 'text' | 'audio' | 'video' | 'image'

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
 * Default desktop configuration
 * 
 * To add apps to desktop, add their names to additionalApps array.
 * To add files, add file objects to the files array.
 */
export const desktopConfig: DesktopConfig = {
  // Additional apps to show on desktop (from AVAILABLE_APPS)
  additionalApps: [
    // 'minesweeper',
    // 'pinball',
    // 'paint',
    // 'wmp',
    // 'cmd',
  ],

  // Files to show on desktop
  files: [
    // Example text file:
    // {
    //   id: 'desktop-note-1',
    //   name: 'My Note.txt',
    //   type: 'text',
    //   path: '/desktop/My Note.txt',
    //   icon: TEXT_FILE_ICON,
    //   content: 'This is a text file on the desktop!',
    // },

    // Example song:
    // {
    //   id: 'desktop-song-1',
    //   name: 'My Song.mp3',
    //   type: 'audio',
    //   path: '/songs/My Song.mp3',
    //   icon: AUDIO_FILE_ICON,
    // },

    // Example video:
    // {
    //   id: 'desktop-video-1',
    //   name: 'My Video.mp4',
    //   type: 'video',
    //   path: '/videos/My Video.mp4',
    //   icon: VIDEO_FILE_ICON,
    // },

    // Example image:
    // {
    //   id: 'desktop-image-1',
    //   name: 'My Photo.jpg',
    //   type: 'image',
    //   path: '/assets/images/My Photo.jpg',
    //   icon: IMAGE_FILE_ICON,
    //   imageSrc: '/assets/images/My Photo.jpg',
    // },
  ],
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
 */
export function getDesktopIcons(): DesktopIcon[] {
  const mainApps: DesktopIcon[] = MAIN_APPS.map(app => ({
    ...app,
    isMainApp: true,
    isFile: false,
  }))

  const additionalApps: DesktopIcon[] = desktopConfig.additionalApps
    .map(appName => {
      const app = AVAILABLE_APPS.find(a => a.name === appName)
      if (!app) return null
      return { ...app, isMainApp: false, isFile: false } as DesktopIcon
    })
    .filter((app): app is DesktopIcon => app !== null)

  const fileIcons: DesktopIcon[] = desktopConfig.files.map(file => ({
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
    default:
      return './assets/gui/icons/Generic Document.png'
  }
}

