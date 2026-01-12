import { createClient } from '@sanity/client'
import imageUrlBuilder from '@sanity/image-url'
import type { SanityImageSource } from '@sanity/image-url'

// Sanity client configuration
const projectId = import.meta.env.VITE_SANITY_PROJECT_ID || ''
const dataset = import.meta.env.VITE_SANITY_DATASET || 'production'

if (!projectId) {
  // console.warn('⚠️ VITE_SANITY_PROJECT_ID is not set! Files from Sanity will not load.')
  // console.warn('Please set VITE_SANITY_PROJECT_ID in your .env file')
} else {
  // console.log('✅ Sanity client configured with projectId:', projectId, 'dataset:', dataset)
}

// Custom fetch function to use proxy in development
const customFetch = import.meta.env.DEV
  ? (url: string | Request | URL, options?: RequestInit): Promise<Response> => {
      // Convert to string if it's a Request or URL object
      const urlString = typeof url === 'string' 
        ? url 
        : url instanceof URL 
          ? url.toString() 
          : url.url
      
      // Replace Sanity API URL with proxy URL
      const proxyUrl = urlString.replace(
        `https://${projectId}.api.sanity.io`,
        '/api/sanity'
      )
      
      // console.log('Proxying request:', urlString, '→', proxyUrl)
      
      return fetch(proxyUrl, options)
    }
  : undefined

// Sanity's ClientConfig expects either boolean or cache control object for fetch
// In dev we proxy through Vite API route; cast is safe because we only use it in DEV
const clientConfig = {
  projectId,
  dataset,
  useCdn: false, // Disable CDN to use API endpoint
  apiVersion: '2024-01-01',
} as const

export const sanityClient = createClient({
  ...clientConfig,
  // cast to bypass Next.js-specific fetch typing; runtime uses standard fetch
  ...(customFetch ? { fetch: customFetch as any } : {}),
})

// Image URL builder
const builder = imageUrlBuilder(sanityClient)

export function urlFor(source: SanityImageSource) {
  return builder.image(source)
}

// GROQ queries
// Get all visible files (for desktop and folders)
// "folder" is resolved from documentsFolder->folderId when set, falling back to legacy string field
export const desktopFilesQuery = `*[_type == "desktopFile" && isVisible == true] | order(order asc, name asc) {
  _id,
  name,
  type,
  // Prefer dynamic documents folder id if set, otherwise use legacy string field
  "folder": coalesce(documentsFolder->folderId, folder),
  path,
  icon,
  content,
  imageSrc,
  "fileUrl": file.asset->url,
  "fileName": file.asset->originalFilename,
  "coverArtUrl": coverArt.asset->url,
  order,
  isVisible
}`

// Get files for folders (all files, not just visible ones, filtered by folder)
// "folder" is resolved from documentsFolder->folderId when set, falling back to legacy string field
export const folderFilesQuery = `*[_type == "desktopFile"] | order(order asc, name asc) {
  _id,
  name,
  type,
  "folder": coalesce(documentsFolder->folderId, folder),
  path,
  icon,
  content,
  imageSrc,
  "fileUrl": file.asset->url,
  "fileName": file.asset->originalFilename,
  "coverArtUrl": coverArt.asset->url,
  "coverArt": coverArt,
  order,
  isVisible
}`

export const desktopConfigQuery = `*[_type == "desktopConfig"][0] {
  additionalApps
}`

export const aiConfigQuery = `*[_type == "aiConfig"][0]{
  systemPrompt,
  knowledgeBase
}`

export const cmdCommandsQuery = `*[_type == "cmdCommand" && isActive == true] | order(command asc) {
  _id,
  command,
  response,
  description,
  isActive
}`

export const socialLinksConfigQuery = `*[_type == "socialLinksConfig"][0]{
  youtube,
  instagram,
  linkedin,
  contactEmail,
  backgroundImage{
    ...,
    "url": asset->url
  },
  profilePicture{
    ...,
    "url": asset->url
  },
  msnUserProfilePicture{
    ...,
    "url": asset->url
  }
}`

export const youtubeConfigQuery = `*[_type == "youtubeConfig"][0]{
  videos[]{
    videoId,
    title,
    thumbnail,
    viewCount
  },
  mainVideoIndex
}`

// Dynamic folders inside Shamlan's Documents
export const documentsFoldersQuery = `*[_type == "documentsFolder"] | order(order asc, name asc) {
  _id,
  name,
  folderId,
  icon,
  // Resolve parent folder id; default to "mydocuments" root when no parent is set
  "parentFolderId": coalesce(parent->folderId, "mydocuments"),
  order
}`


