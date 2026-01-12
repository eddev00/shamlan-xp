/**
 * General Configuration
 *
 * - Desktop background image
 * - Social media links for YouTube, Instagram, and LinkedIn
 * These can be managed through Sanity CMS with defaults as fallback.
 */

export type SocialLinksConfig = {
  youtube: string
  instagram: string
  linkedin: string
  /**
   * Optional background image URL for the desktop.
   * When not provided, the app falls back to the built-in Bliss image.
   */
  backgroundImageUrl?: string
  /**
   * Contact email address for contact form submissions
   */
  contactEmail?: string
  /**
   * User profile picture URL (should be 1:1 ratio / square image)
   */
  profilePictureUrl?: string
  /**
   * MSN user profile picture URL
   */
  msnUserProfilePictureUrl?: string
}

/**
 * Default configuration (fallback)
 */
export const defaultSocialLinks: SocialLinksConfig = {
  youtube: 'https://www.youtube.com',
  instagram: 'https://www.instagram.com',
  linkedin: 'https://www.linkedin.com',
  backgroundImageUrl: '/assets/bgs/bliss.jpg',
}

// Store for runtime config from Sanity
let runtimeConfig: SocialLinksConfig | null = null

/**
 * Initialize general config from Sanity
 * Call this on app startup
 */
export async function initializeSocialLinksConfig(): Promise<void> {
  try {
    const { fetchSocialLinksConfig } = await import('../services/sanityService')
    const config = await fetchSocialLinksConfig()
    if (config) {
      runtimeConfig = config
    } else {
      runtimeConfig = defaultSocialLinks
    }
  } catch (error) {
    // console.error('Failed to initialize social links config from Sanity:', error)
    // Fallback to default config
    runtimeConfig = defaultSocialLinks
  }
}

/**
 * Get current general config (from Sanity or fallback)
 */
export function getSocialLinksConfig(): SocialLinksConfig {
  return runtimeConfig || defaultSocialLinks
}

/**
 * Update general config (for runtime updates)
 */
export function updateSocialLinksConfig(config: SocialLinksConfig): void {
  runtimeConfig = config
}
