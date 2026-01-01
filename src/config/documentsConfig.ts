import type { FileSystemItem } from "../components/windows/file-explorer/FileExplorer";
import { sanityClient, folderFilesQuery, urlFor, documentsFoldersQuery } from "../lib/sanity";
import { extractExtensionFromUrl } from "../utils/fileUtils";

// Icon paths
const MY_MUSIC_ICON = "./assets/gui/desktop/My Music.png";
const MY_PICTURES_ICON = "./assets/gui/desktop/My Pictures.png";
const MY_VIDEOS_ICON = "./assets/gui/desktop/My Videos.png";
const IMAGE_FILE_ICON = "./assets/gui/icons/JPG.png";
const PDF_FILE_ICON = "./assets/gui/icons/pdf-file.webp";
export const AUDIO_FILE_ICON = "./assets/gui/icons/Generic Audio.png";
export const VIDEO_FILE_ICON = "./assets/gui/icons/video-file.webp";
const FOLDER_ICON = "./assets/gui/icons/Folder Closed.png";

/**
 * Configuration for "Shamlan's Documents" folder structure
 * 
 * You can configure:
 * - Folders: Add folders that can contain other items
 * - PDFs: Add PDF files directly or in folders
 * - Images: Add image files (jpg, png, gif, etc.)
 * - Songs: Add audio files (mp3, wav, etc.)
 * - Videos: Add video files (mp4, avi, etc.)
 * 
 * Each item can have:
 * - id: Unique identifier (required)
 * - name: Display name (required)
 * - type: "folder" | "file" (required)
 * - icon: Custom icon path (optional, will use default if not provided)
 * - size: File size string (optional, e.g., "245 KB")
 * - modified: Last modified date string (optional, e.g., "11/24/2025 2:00 PM")
 * - extension: File extension (optional, will be inferred from name if not provided)
 * - content: For text files, the text content. For PDFs/images/audio/video, the file path
 * - imageSrc: For image files, the image source path
 * - children: For folders, the items inside (optional, can be configured separately)
 */
export const documentsConfig: {
  root: FileSystemItem[];
  folders: Record<string, FileSystemItem[]>;
} = {
  // Root level items in "Shamlan's Documents"
  root: [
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
    // {
    //   id: "welcome-note",
    //   name: "Welcome.txt",
    //   type: "file",
    //   icon: TEXT_FILE_ICON,
    //   extension: "txt",
    //   size: "4 KB",
    //   modified: "11/24/2025 1:00 PM",
    //   content:
    //     "Welcome to the XP replica!\n\nDouble-click any text document to open it in Notepad.\nFeel free to edit this file and play around.",
    // },
  ],

  // Contents of each folder
  folders: {
    // My Music folder - now populated exclusively from Sanity (no static files here)
    music: [],

    // My Pictures folder - add your images here
    pictures: [
     
      // Add more images here:
      // {
      //   id: "image-1",
      //   name: "My Photo.jpg",
      //   type: "file",
      //   icon: IMAGE_FILE_ICON,
      //   extension: "jpg",
      //   size: "512 KB",
      //   modified: "11/24/2025 2:00 PM",
      //   imageSrc: "/assets/images/my-photo.jpg",
      // },
    ],

    // My Videos folder - now populated exclusively from Sanity (no static files here)
    videos: [],

    // You can add more custom folders here:
    // "my-custom-folder": [
    //   {
    //     id: "custom-file",
    //     name: "Custom File.txt",
    //     type: "file",
    //     icon: TEXT_FILE_ICON,
    //     extension: "txt",
    //     size: "2 KB",
    //     modified: "11/24/2025 2:00 PM",
    //     content: "This is a custom file in a custom folder!",
    //   },
    // ],
  },
};

// Cache for Sanity files to avoid repeated fetches
let sanityFilesCache: FileSystemItem[] | null = null;
let sanityFilesCacheTime: number = 0;
const CACHE_DURATION = 30000; // 30 seconds

// Cache for Sanity folders (dynamic directories)
type SanityDocumentsFolder = {
  _id: string;
  name: string;
  folderId: string;
  icon?: string;
  parentFolderId?: string;
};

// Map of parentFolderId -> folder items that live inside it
let sanityFoldersCache: Record<string, FileSystemItem[]> | null = null;
let sanityFoldersCacheTime = 0;
const FOLDERS_CACHE_DURATION = 30000; // 30 seconds

/**
 * Fetch files from Sanity and convert them to FileSystemItem format
 */
async function fetchSanityFiles(): Promise<FileSystemItem[]> {
  // Use cache if available and fresh
  const now = Date.now();
  if (sanityFilesCache && (now - sanityFilesCacheTime) < CACHE_DURATION) {
    return sanityFilesCache;
  }

  try {
    // Fetch all files (not just visible ones) for folder display
    const allSanityFiles = await sanityClient.fetch<Array<{
      _id: string;
      name: string;
      type: string;
      folder?: string;
      path?: string;
      icon?: string;
      content?: string;
      imageSrc?: string;
      fileUrl?: string;
      coverArtUrl?: string;
      coverArt?: {
        _type: string;
        asset: {
          _ref: string;
          _type: string;
        };
      } | null;
    }>>(folderFilesQuery);
    const fileSystemItems: FileSystemItem[] = allSanityFiles.map((file) => {
      // Determine file extension from name, or extract from fileUrl if name has no extension
      let extension = file.name.split('.').pop()?.toLowerCase() || '';
      
      // If name doesn't have an extension, try to extract it from fileUrl
      // This allows files to work without extensions in the name field
      if (!extension && file.fileUrl) {
        extension = extractExtensionFromUrl(file.fileUrl);
      }
      
      // Determine icon based on file type
      let icon = file.icon;
      if (!icon) {
        if (file.type === 'audio') icon = AUDIO_FILE_ICON;
        else if (file.type === 'video') icon = VIDEO_FILE_ICON;
        else if (file.type === 'image') icon = IMAGE_FILE_ICON;
        else if (file.type === 'pdf') icon = PDF_FILE_ICON;
        else if (extension === 'pdf') icon = PDF_FILE_ICON;
        else icon = AUDIO_FILE_ICON; // default
      }
      
      return {
        id: `sanity-${file._id}`,
        name: file.name,
        type: 'file' as const,
        icon: icon,
        extension,
        size: 'Unknown', // Sanity doesn't provide size easily
        modified: new Date().toLocaleString(),
        content: file.fileUrl || file.path, // Use Sanity CDN URL if available
        imageSrc: file.imageSrc,
        // Store folder for filtering
        folder: file.folder,
        // Store file type from Sanity for proper type detection
        fileType: file.type as 'audio' | 'video' | 'image' | 'text' | 'pdf',
        // Store cover art URL for audio files - prefer coverArtUrl from query (if it's a valid URL), otherwise build from coverArt object using urlFor
        coverArt: (file.coverArtUrl && file.coverArtUrl.trim() !== '') 
          ? file.coverArtUrl 
          : (file.coverArt ? urlFor(file.coverArt).url() : undefined),
      } as FileSystemItem & { folder?: string; coverArt?: string; fileType?: 'audio' | 'video' | 'image' | 'text' | 'pdf' };
    });

    // Update cache
    sanityFilesCache = fileSystemItems;
    sanityFilesCacheTime = now;
    
    return fileSystemItems;
  } catch {
    // console.error('Error fetching files from Sanity');
    return [];
  }
}

/**
 * Fetch folders (directories) from Sanity and convert them to FileSystemItem format,
 * grouped by their parent folder id. Supports nesting via parentFolderId.
 */
async function fetchSanityFolders(): Promise<Record<string, FileSystemItem[]>> {
  const now = Date.now();
  if (sanityFoldersCache && (now - sanityFoldersCacheTime) < FOLDERS_CACHE_DURATION) {
    return sanityFoldersCache;
  }

  try {
    const sanityFolders = await sanityClient.fetch<SanityDocumentsFolder[]>(documentsFoldersQuery);

    const foldersByParent: Record<string, FileSystemItem[]> = {};

    sanityFolders.forEach((folder) => {
      const parentId = folder.parentFolderId || "mydocuments";

      if (!foldersByParent[parentId]) {
        foldersByParent[parentId] = [];
      }

      foldersByParent[parentId].push({
        id: folder.folderId,
        name: folder.name,
        type: "folder",
        icon: folder.icon || FOLDER_ICON,
      });
    });

    // Sort folders by name within each parent for stable ordering
    Object.values(foldersByParent).forEach((items) => {
      items.sort((a, b) => a.name.localeCompare(b.name));
    });

    sanityFoldersCache = foldersByParent;
    sanityFoldersCacheTime = now;

    return foldersByParent;
  } catch {
    return {};
  }
}

/**
 * Get files from Sanity that belong to a specific folder
 * Now uses folder field instead of path matching
 */
function getSanityFilesForFolder(folderId: string, sanityFiles: FileSystemItem[]): FileSystemItem[] {
  // Filter by folder field if available, otherwise fall back to path matching
  return sanityFiles.filter((file) => {
    // Check if file has folder metadata (stored in a custom property)
    const fileWithFolder = file as FileSystemItem & { folder?: string };
    if (fileWithFolder.folder) {
      // Allow "mydocuments" folder id to receive items tagged as root or mydocuments
      if (folderId === 'mydocuments') {
        return fileWithFolder.folder === 'mydocuments' || fileWithFolder.folder === 'root';
      }
      return fileWithFolder.folder === folderId;
    }
    
    // Fallback to path matching for backwards compatibility
    const pathMap: Record<string, string> = {
      music: '/songs/',
      videos: '/videos/',
      pictures: '/images/',
      mydocuments: '/documents/',
    };
    const folderPath = pathMap[folderId];
    if (!folderPath) return false;
    
    const content = file.content || '';
    return content.startsWith(folderPath) || content.includes(folderPath);
  });
}

/**
 * Helper function to get all items for a given folder path
 * Now includes files from Sanity CMS
 */
export async function getDocumentsFolderItemsAsync(folderId: string): Promise<FileSystemItem[]> {
  let staticItems: FileSystemItem[] =
    folderId === 'mydocuments'
      ? documentsConfig.root
      : documentsConfig.folders[folderId] || [];

  // Add dynamic subfolders from Sanity (if any exist under this folder)
  const sanityFoldersByParent = await fetchSanityFolders();
  const dynamicSubfolders = sanityFoldersByParent[folderId] || [];

  // Merge static and dynamic folders, avoiding duplicates by id
  const mergedStaticAndFolders: FileSystemItem[] = [...staticItems];
  const existingFolderIds = new Set(staticItems.filter(item => item.type === 'folder').map(item => item.id));

  dynamicSubfolders.forEach((folder) => {
    if (!existingFolderIds.has(folder.id)) {
      mergedStaticAndFolders.push(folder);
    }
  });
  
  // Fetch Sanity files
  const sanityFiles = await fetchSanityFiles();
  const sanityItemsForFolder = getSanityFilesForFolder(folderId, sanityFiles);
  
  // Merge static and Sanity files, avoiding duplicates by name
  const mergedItems: FileSystemItem[] = [...mergedStaticAndFolders];
  const existingNames = new Set(mergedStaticAndFolders.map(item => item.name.toLowerCase()));
  
  sanityItemsForFolder.forEach((sanityItem) => {
    if (!existingNames.has(sanityItem.name.toLowerCase())) {
      mergedItems.push(sanityItem);
    }
  });
  
  return mergedItems;
}

/**
 * Synchronous version (for backwards compatibility)
 * Returns static items immediately, Sanity items will be added when fetched
 */
export function getDocumentsFolderItems(folderId: string): FileSystemItem[] {
  if (folderId === 'mydocuments') return documentsConfig.root;
  return documentsConfig.folders[folderId] || [];
}

/**
 * Helper function to get root items
 */
export function getDocumentsRootItems(): FileSystemItem[] {
  return documentsConfig.root;
}

/**
 * Get all media files (audio and video) from documents
 * Returns a playlist format for Windows Media Player
 * Now includes files from Sanity CMS
 */
export async function getAllMediaFilesAsync(): Promise<Array<{
  name: string
  src: string
  type: 'audio' | 'video'
  coverArt?: string
}>> {
  const playlist: Array<{
    name: string
    src: string
    type: 'audio' | 'video'
    coverArt?: string
  }> = []

  // Helper to check if a file is audio
  // Check fileType from Sanity first (for files without extensions in name)
  const isAudioFile = (item: FileSystemItem) => {
    const itemWithType = item as typeof item & { fileType?: string }
    if (itemWithType.fileType === 'audio') return true
    
    const lower = item.name.toLowerCase()
    return (
      item.extension === 'mp3' ||
      item.extension === 'wav' ||
      item.extension === 'ogg' ||
      item.extension === 'm4a' ||
      lower.endsWith('.mp3') ||
      lower.endsWith('.wav') ||
      lower.endsWith('.ogg') ||
      lower.endsWith('.m4a')
    )
  }

  // Helper to check if a file is video
  // Check fileType from Sanity first (for files without extensions in name)
  const isVideoFile = (item: FileSystemItem) => {
    const itemWithType = item as typeof item & { fileType?: string }
    if (itemWithType.fileType === 'video') return true
    
    const lower = item.name.toLowerCase()
    return (
      item.extension === 'mp4' ||
      item.extension === 'avi' ||
      item.extension === 'mov' ||
      item.extension === 'wmv' ||
      lower.endsWith('.mp4') ||
      lower.endsWith('.avi') ||
      lower.endsWith('.mov') ||
      lower.endsWith('.wmv')
    )
  }

  // Get all media files from static folders
  Object.values(documentsConfig.folders).forEach((folderItems) => {
    folderItems.forEach((item) => {
      if (item.type === 'file' && (isAudioFile(item) || isVideoFile(item))) {
        const filePath = item.content || (isAudioFile(item) ? `/assets/audio/${item.name}` : `/assets/videos/${item.name}`)
        
        // Try to find cover art for audio files
        let coverArt: string | undefined = undefined
        if (isAudioFile(item) && item.id.startsWith('song-')) {
          // Try to match cover art filename (remove extension and add .jpg)
          const baseName = item.name.replace(/\.(mp3|wav|ogg|m4a)$/i, '')
          // WMP will handle missing cover art files gracefully
          coverArt = `/songs/cover-art/${baseName}.jpg`
        }
        
        playlist.push({
          name: item.name,
          src: filePath as string,
          type: isAudioFile(item) ? 'audio' : 'video',
          coverArt,
        })
      }
    })
  })

  // Get media files from Sanity
  try {
    const sanityFiles = await fetchSanityFiles()
    sanityFiles.forEach((item) => {
      if (item.type === 'file' && (isAudioFile(item) || isVideoFile(item))) {
        const filePath = item.content || (isAudioFile(item) ? `/assets/audio/${item.name}` : `/assets/videos/${item.name}`)
        
        // Get cover art from Sanity data if available
        // Type assertion to access the coverArt property we added
        const itemWithCoverArt = item as FileSystemItem & { folder?: string; coverArt?: string }
        let coverArt: string | undefined = itemWithCoverArt.coverArt
        
        // Only use fallback if coverArt is not set AND it's an audio file from Sanity
        if (!coverArt && isAudioFile(item) && item.id.startsWith('sanity-')) {
          const baseName = item.name.replace(/\.(mp3|wav|ogg|m4a)$/i, '')
          coverArt = `/songs/cover-art/${baseName}.jpg`
        }
        
        playlist.push({
          name: item.name,
          src: filePath as string,
          type: isAudioFile(item) ? 'audio' : 'video',
          coverArt,
        })
      }
    })
  } catch {
    // console.error('Error fetching Sanity files for media player')
  }

  return playlist
}

/**
 * Synchronous version (for backwards compatibility)
 * Returns only static files, use getAllMediaFilesAsync for Sanity files
 */
export function getAllMediaFiles(): Array<{
  name: string
  src: string
  type: 'audio' | 'video'
  coverArt?: string
}> {
  const playlist: Array<{
    name: string
    src: string
    type: 'audio' | 'video'
    coverArt?: string
  }> = []

  // Helper to check if a file is audio
  // Check fileType from Sanity first (for files without extensions in name)
  const isAudioFile = (item: FileSystemItem) => {
    const itemWithType = item as typeof item & { fileType?: string }
    if (itemWithType.fileType === 'audio') return true
    
    const lower = item.name.toLowerCase()
    return (
      item.extension === 'mp3' ||
      item.extension === 'wav' ||
      item.extension === 'ogg' ||
      item.extension === 'm4a' ||
      lower.endsWith('.mp3') ||
      lower.endsWith('.wav') ||
      lower.endsWith('.ogg') ||
      lower.endsWith('.m4a')
    )
  }

  // Helper to check if a file is video
  // Check fileType from Sanity first (for files without extensions in name)
  const isVideoFile = (item: FileSystemItem) => {
    const itemWithType = item as typeof item & { fileType?: string }
    if (itemWithType.fileType === 'video') return true
    
    const lower = item.name.toLowerCase()
    return (
      item.extension === 'mp4' ||
      item.extension === 'avi' ||
      item.extension === 'mov' ||
      item.extension === 'wmv' ||
      lower.endsWith('.mp4') ||
      lower.endsWith('.avi') ||
      lower.endsWith('.mov') ||
      lower.endsWith('.wmv')
    )
  }

  Object.values(documentsConfig.folders).forEach((folderItems) => {
    folderItems.forEach((item) => {
      if (item.type === 'file' && (isAudioFile(item) || isVideoFile(item))) {
        const filePath = item.content || (isAudioFile(item) ? `/assets/audio/${item.name}` : `/assets/videos/${item.name}`)
        let coverArt: string | undefined = undefined
        if (isAudioFile(item) && item.id.startsWith('song-')) {
          const baseName = item.name.replace(/\.(mp3|wav|ogg|m4a)$/i, '')
          coverArt = `/songs/cover-art/${baseName}.jpg`
        }
        playlist.push({
          name: item.name,
          src: filePath as string,
          type: isAudioFile(item) ? 'audio' : 'video',
          coverArt,
        })
      }
    })
  })

  return playlist
}

