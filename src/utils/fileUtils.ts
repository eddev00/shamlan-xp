/**
 * File utility functions
 * 
 * These utilities ensure files work correctly even when the name field
 * in Sanity doesn't include the extension. The fileUrl from Sanity
 * always includes the correct extension since it's the actual uploaded file.
 */

export type FileType = 'audio' | 'video' | 'image' | 'text' | 'pdf'

/**
 * Common file extensions for each file type
 */
const FILE_EXTENSIONS: Record<FileType, string[]> = {
  audio: ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac', '.wma'],
  video: ['.mp4', '.webm', '.ogg', '.mov', '.avi', '.mkv', '.wmv', '.flv', '.m4v'],
  image: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg', '.ico'],
  text: ['.txt', '.md', '.log', '.json', '.xml', '.csv'],
  pdf: ['.pdf'],
}

/**
 * Extract file extension from a URL or path
 * Returns the extension without the dot (e.g., "mp3" not ".mp3")
 */
export function extractExtensionFromUrl(url: string | undefined | null): string {
  if (!url) return ''
  
  try {
    // Remove query parameters and hash
    const urlWithoutQuery = url.split('?')[0].split('#')[0]
    // Get the last part after the last slash
    const fileName = urlWithoutQuery.split('/').pop() || ''
    // Extract extension
    const parts = fileName.split('.')
    if (parts.length > 1) {
      return parts.pop()?.toLowerCase() || ''
    }
  } catch {
    // If parsing fails, return empty string
  }
  
  return ''
}

/**
 * Get the best file URL for a file
 * Prioritizes fileUrl from Sanity (which has the correct extension),
 * then falls back to imageSrc, then path
 * 
 * @param fileUrl - The fileUrl from Sanity (CDN URL with extension)
 * @param imageSrc - Alternative image source
 * @param path - Fallback path
 * @returns The best available file URL
 */
export function getBestFileUrl(
  fileUrl?: string,
  imageSrc?: string,
  path?: string
): string | undefined {
  // fileUrl from Sanity always has the correct extension
  if (fileUrl) return fileUrl
  if (imageSrc) return imageSrc
  return path
}

/**
 * Check if a URL/path has an extension from a given list
 */
function hasExtension(url: string, extensions: string[]): boolean {
  const lowerUrl = url.toLowerCase()
  return extensions.some(ext => lowerUrl.endsWith(ext))
}

/**
 * Get file URL with extension guarantee
 * If fileUrl is provided, use it (it already has the extension from Sanity)
 * Otherwise, try to find a URL/path with the correct extension
 * 
 * @param fileType - The type of file (audio, video, image, text, pdf)
 * @param fileUrl - The fileUrl from Sanity (preferred, has extension)
 * @param imageSrc - Alternative image source
 * @param path - Fallback path
 * @returns A file URL that should work for the given file type
 */
export function getFileUrlWithExtension(
  fileType: FileType,
  fileUrl?: string,
  imageSrc?: string,
  path?: string
): string | undefined {
  // Always prefer fileUrl from Sanity - it has the correct extension
  if (fileUrl) return fileUrl
  
  const extensions = FILE_EXTENSIONS[fileType]
  
  // Check imageSrc if provided
  if (imageSrc && hasExtension(imageSrc, extensions)) {
    return imageSrc
  }
  
  // Check path if provided
  if (path && hasExtension(path, extensions)) {
    return path
  }
  
  // Return the first available option even without extension
  // (might work if server handles it, or fileUrl will be used in practice)
  return imageSrc || path
}
