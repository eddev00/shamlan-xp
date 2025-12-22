/**
 * Social Links Configuration
 * 
 * Configure social media links for YouTube, Instagram, and LinkedIn.
 * These can be managed through Sanity CMS with defaults as fallback.
 */

export type SocialLinksConfig = {
  youtube: string
  instagram: string
  linkedin: string
}

/**
 * Default social links (fallback)
 */
export const defaultSocialLinks: SocialLinksConfig = {
  youtube: 'https://www.youtube.com',
  instagram: 'https://www.instagram.com',
  linkedin: 'https://www.linkedin.com',
}

// Store for runtime config from Sanity
let runtimeConfig: SocialLinksConfig | null = null

/**
 * Initialize social links config from Sanity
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
 * Get current social links config (from Sanity or fallback)
 */
export function getSocialLinksConfig(): SocialLinksConfig {
  return runtimeConfig || defaultSocialLinks
}

/**
 * Update social links config (for runtime updates)
 */
export function updateSocialLinksConfig(config: SocialLinksConfig): void {
  runtimeConfig = config
}










