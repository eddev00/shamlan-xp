import { sanityClient, desktopFilesQuery, desktopConfigQuery, aiConfigQuery, cmdCommandsQuery, socialLinksConfigQuery } from '../lib/sanity'
import type { DesktopFile, DesktopConfig } from '../config/desktopConfig'
import type { AiRuntimeConfig } from '../config/aiConfig'
import type { SocialLinksConfig } from '../config/socialLinksConfig'

/**
 * Transform Sanity file data to DesktopFile format
 */
function transformSanityFileToDesktopFile(sanityFile: any): DesktopFile {
  // Use Sanity file URL if available, otherwise use the path
  const fileUrl = sanityFile.fileUrl || sanityFile.path
  
  // Generate path based on folder if not provided
  const folderPathMap: Record<string, string> = {
    music: '/songs/',
    videos: '/videos/',
    pictures: '/images/',
    pdfs: '/pdfs/',
    desktop: '/desktop/',
  }
  const generatedPath = sanityFile.folder 
    ? `${folderPathMap[sanityFile.folder] || '/songs/'}${sanityFile.name}`
    : sanityFile.path || fileUrl
  
  return {
    id: sanityFile._id,
    name: sanityFile.name,
    type: sanityFile.type as DesktopFile['type'],
    path: generatedPath,
    icon: sanityFile.icon,
    content: sanityFile.content,
    imageSrc: sanityFile.imageSrc || fileUrl, // For images, use fileUrl if no imageSrc
    // Store the file URL for actual file access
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
    console.log('Fetching all visible desktop files from Sanity...')
    const files = await sanityClient.fetch(desktopFilesQuery)
    console.log('Raw files from Sanity:', files)
    const transformed = files.map(transformSanityFileToDesktopFile)
    console.log('Transformed files:', transformed)
    return transformed
  } catch (error) {
    console.error('Error fetching desktop files from Sanity:', error)
    return []
  }
}

/**
 * Fetch desktop configuration from Sanity
 */
export async function fetchDesktopConfig(): Promise<DesktopConfig> {
  try {
    const config = await sanityClient.fetch(desktopConfigQuery)
    console.log('Desktop Config from Sanity:', config)
    
    // Get files from Desktop Configuration if it exists and has files
    let files: DesktopFile[] = []
    if (config && config.files && config.files.length > 0) {
      // Use files from Desktop Configuration
      console.log('Using files from Desktop Configuration:', config.files.length)
      files = config.files.map(transformSanityFileToDesktopFile)
    } else {
      // If no Desktop Configuration or no files linked, fetch all visible files directly
      console.log('No Desktop Configuration or no files linked, fetching all visible files...')
      files = await fetchDesktopFiles()
      console.log('Fetched visible files:', files.length)
    }

    return {
      additionalApps: config?.additionalApps || [],
      files: files,
    }
  } catch (error) {
    console.error('Error fetching desktop config from Sanity:', error)
    // Fallback: try to fetch all visible files directly
    try {
      console.log('Trying fallback: fetching all visible files...')
      const files = await fetchDesktopFiles()
      console.log('Fallback fetched files:', files.length)
      return {
        additionalApps: [],
        files: files,
      }
    } catch (fallbackError) {
      console.error('Error fetching files as fallback:', fallbackError)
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
    console.error('Error fetching AI config from Sanity:', error)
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
    console.error('Error fetching CMD commands from Sanity:', error)
    return []
  }
}

/**
 * Fetch social links configuration from Sanity
 */
export async function fetchSocialLinksConfig(): Promise<SocialLinksConfig | null> {
  try {
    const config = await sanityClient.fetch(socialLinksConfigQuery)
    if (!config || (!config.youtube && !config.instagram && !config.linkedin)) {
      return null
    }
    return {
      youtube: config.youtube || 'https://www.youtube.com',
      instagram: config.instagram || 'https://www.instagram.com',
      linkedin: config.linkedin || 'https://www.linkedin.com',
    }
  } catch (error) {
    console.error('Error fetching social links config from Sanity:', error)
    return null
  }
}

