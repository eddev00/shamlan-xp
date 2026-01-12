import { sanityClient, desktopFilesQuery, desktopConfigQuery, aiConfigQuery, cmdCommandsQuery, socialLinksConfigQuery, youtubeConfigQuery } from '../lib/sanity'
import type { DesktopFile, DesktopConfig } from '../config/desktopConfig'
import type { AiRuntimeConfig } from '../config/aiConfig'
import type { SocialLinksConfig } from '../config/socialLinksConfig'
import type { YouTubeConfig } from '../config/youtubeConfig'
import { getBestFileUrl } from '../utils/fileUtils'

/**
 * Transform Sanity file data to DesktopFile format
 * 
 * Note: fileUrl from Sanity always includes the correct file extension
 * since it's the CDN URL of the actual uploaded file. This means users
 * don't need to specify extensions in the name field.
 */
function transformSanityFileToDesktopFile(sanityFile: any): DesktopFile {
  // fileUrl from Sanity always has the correct extension (it's the uploaded file's CDN URL)
  // Always prefer fileUrl for actual file access
  const fileUrl = sanityFile.fileUrl
  
  // Generate path based on folder if not provided (used for display/organization)
  const folderPathMap: Record<string, string> = {
    music: '/songs/',
    videos: '/videos/',
    pictures: '/images/',
    pdfs: '/pdfs/',
    desktop: '/desktop/',
  }
  const generatedPath = sanityFile.folder 
    ? `${folderPathMap[sanityFile.folder] || '/songs/'}${sanityFile.name}`
    : sanityFile.path || fileUrl || ''
  
  // For images, prefer fileUrl over imageSrc since fileUrl has the correct extension
  const imageSrc = getBestFileUrl(fileUrl, sanityFile.imageSrc, sanityFile.path)
  
  return {
    id: sanityFile._id,
    name: sanityFile.name, // Name can be without extension - fileUrl handles the actual file
    type: sanityFile.type as DesktopFile['type'],
    path: generatedPath,
    icon: sanityFile.icon,
    content: sanityFile.content,
    imageSrc: imageSrc,
    // Store the file URL for actual file access (always has extension from Sanity)
    fileUrl: fileUrl,
    // Store folder for folder matching
    folder: sanityFile.folder,
  }
}

/**
 * Fetch all desktop files from Sanity
 */
export async function fetchDesktopFiles(): Promise<DesktopFile[]> {
  try {
    // console.log('Fetching all visible desktop files from Sanity...')
    const files = await sanityClient.fetch(desktopFilesQuery)
    // console.log('Raw files from Sanity:', files)
    const transformed = files.map(transformSanityFileToDesktopFile)
    // console.log('Transformed files:', transformed)
    return transformed
  } catch (error) {
    // console.error('Error fetching desktop files from Sanity:', error)
    return []
  }
}

/**
 * Fetch desktop configuration from Sanity
 */
export async function fetchDesktopConfig(): Promise<DesktopConfig> {
  try {
    const config = await sanityClient.fetch(desktopConfigQuery)
    // console.log('Desktop Config from Sanity:', config)
    
    // Always fetch all visible files directly (files are managed separately in Files Management)
    const files = await fetchDesktopFiles()
    // console.log('Fetched visible files:', files.length)

    return {
      additionalApps: config?.additionalApps || [],
      files: files,
    }
  } catch (error) {
    // console.error('Error fetching desktop config from Sanity:', error)
    // Fallback: try to fetch all visible files directly
    try {
      // console.log('Trying fallback: fetching all visible files...')
      const files = await fetchDesktopFiles()
      // console.log('Fallback fetched files:', files.length)
      return {
        additionalApps: [],
        files: files,
      }
    } catch (fallbackError) {
      // console.error('Error fetching files as fallback:', fallbackError)
      // Return default config on error
      return {
        additionalApps: [],
        files: [],
      }
    }
  }
}

/**
 * Get file URL from Sanity asset
 */
export function getFileUrl(fileUrl: string | undefined): string | undefined {
  if (!fileUrl) return undefined
  // Sanity CDN URLs are already complete
  return fileUrl
}

export type RemoteAiConfig = Pick<AiRuntimeConfig, 'systemPrompt' | 'knowledgeBase'>

export async function fetchAiConfig(): Promise<RemoteAiConfig | null> {
  try {
    const config = await sanityClient.fetch(aiConfigQuery)
    if (!config) return null
    return {
      systemPrompt: config.systemPrompt || '',
      knowledgeBase: config.knowledgeBase || '',
    }
  } catch (error) {
    // console.error('Error fetching AI config from Sanity:', error)
    return null
  }
}

export type CustomCmdCommand = {
  id: string
  command: string
  response: string
  description?: string
}

/**
 * Fetch custom CMD commands from Sanity
 */
export async function fetchCmdCommands(): Promise<CustomCmdCommand[]> {
  try {
    const commands = await sanityClient.fetch(cmdCommandsQuery)
    return commands.map((cmd: any) => ({
      id: cmd._id,
      command: cmd.command.toLowerCase(),
      response: cmd.response,
      description: cmd.description,
    }))
  } catch (error) {
    // console.error('Error fetching CMD commands from Sanity:', error)
    return []
  }
}

/**
 * Fetch social links configuration from Sanity
 */
export async function fetchSocialLinksConfig(): Promise<SocialLinksConfig | null> {
  try {
    const config = await sanityClient.fetch(socialLinksConfigQuery)
    if (!config || (!config.youtube && !config.instagram && !config.linkedin && !config.backgroundImage && !config.contactEmail && !config.profilePicture)) {
      return null
    }
    return {
      youtube: config.youtube || 'https://www.youtube.com',
      instagram: config.instagram || 'https://www.instagram.com',
      linkedin: config.linkedin || 'https://www.linkedin.com',
      backgroundImageUrl: config.backgroundImage?.url || '/assets/bgs/bliss.jpg',
      contactEmail: config.contactEmail,
      profilePictureUrl: config.profilePicture?.url,
      msnUserProfilePictureUrl: config.msnUserProfilePicture?.url,
    }
  } catch (error) {
    // console.error('Error fetching social links config from Sanity:', error)
    return null
  }
}

/**
 * Extract YouTube video ID from various URL formats
 */
function extractVideoId(input: string): string {
  if (!input) return input;
  
  // If it's already just an ID (11 characters, alphanumeric + dash + underscore)
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return input;
  }
  
  // Try to extract from various YouTube URL formats
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /^https?:\/\/.*\/([a-zA-Z0-9_-]{11})/,
  ];
  
  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }
  
  // If no pattern matches, try to find an 11-character ID in the string
  const idMatch = input.match(/[a-zA-Z0-9_-]{11}/);
  if (idMatch) {
    return idMatch[0];
  }
  
  // Return as-is if we can't extract
  return input;
}

/**
 * Fetch YouTube configuration from Sanity
 */
export async function fetchYouTubeConfig(): Promise<YouTubeConfig | null> {
  try {
    const config = await sanityClient.fetch(youtubeConfigQuery)
    if (!config || !config.videos || config.videos.length === 0) {
      return null
    }
    
    // Process videos to extract video IDs and ensure thumbnails are generated
    const videos = config.videos.map((video: any) => {
      const videoId = extractVideoId(video.videoId);
      return {
        videoId,
        title: video.title || undefined,
        thumbnail: video.thumbnail || `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
        viewCount: video.viewCount || undefined,
      };
    })
    
    return {
      videos,
      mainVideoIndex: config.mainVideoIndex ?? 0,
    }
  } catch (error) {
    // console.error('Error fetching YouTube config from Sanity:', error)
    return null
  }
}

