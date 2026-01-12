export type YouTubeVideo = {
  videoId: string
  title?: string
  thumbnail?: string
  viewCount?: number
}

export type YouTubeConfig = {
  videos: YouTubeVideo[]
  mainVideoIndex: number
}

