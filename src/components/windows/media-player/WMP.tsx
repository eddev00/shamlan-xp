import { useState, useRef, useEffect, useMemo, useCallback } from "react"
import { useWindows } from "../../../contexts/WindowContext"
import "./wmp9.css"

type WMPPayload = {
  mediaPath?: string
  fileName?: string
  type?: 'audio' | 'video'
  playlist?: PlaylistItem[]
  startIndex?: number
}

type WMPProps = {
  windowId: string
  payload?: Record<string, unknown>
}

type PlaylistItem = {
  name: string
  src: string
  coverArt?: string
  type?: 'audio' | 'video'
}

type VisualizationMode = 'ocean-mist' | 'fire-storm' | 'bars' | 'cover-art'

export function WMP({ windowId, payload }: WMPProps) {
  const { closeWindow, minimizeWindow, maximizeWindow, restoreWindow, updateWindowProperty, updateWindowSize, getActiveWindow } = useWindows()
  const audioRef = useRef<HTMLAudioElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const playbackContainerRef = useRef<HTMLDivElement>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const coverArtRef = useRef<string | null>(null)
  const coverArtImageRef = useRef<HTMLImageElement | null>(null)
  const audioSetupCompleteRef = useRef<boolean>(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [playlistVisible, setPlaylistVisible] = useState(true)
  // Check if screen width is less than 450px - auto-collapse nav on small screens
  const [isSmallScreen, setIsSmallScreen] = useState(() => globalThis.window.innerWidth < 450)
  const [navCollapsed, setNavCollapsed] = useState(() => globalThis.window.innerWidth < 450)
  const [frameHidden, setFrameHidden] = useState(false)

  // Update isSmallScreen and navCollapsed on window resize
  useEffect(() => {
    const handleResize = () => {
      const smallScreen = globalThis.window.innerWidth < 450
      setIsSmallScreen(smallScreen)
      // Auto-collapse nav on small screens
      if (smallScreen) {
        setNavCollapsed(true)
      }
    }
    globalThis.window.addEventListener('resize', handleResize)
    return () => globalThis.window.removeEventListener('resize', handleResize)
  }, [])
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [currentTrack, setCurrentTrack] = useState(0)
  const [seekPosition, setSeekPosition] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [volume, setVolume] = useState(100)
  const [visualizationMode, setVisualizationMode] = useState<VisualizationMode>('ocean-mist')
  const [coverArtUrl, setCoverArtUrl] = useState<string | null>(null)
  const [isResizing, setIsResizing] = useState(false)
  const [isSeeking, setIsSeeking] = useState(false)
  const [isVolumeDragging, setIsVolumeDragging] = useState(false)
  const resizeStartRef = useRef<{
    x: number
    y: number
    width: number
    height: number
    left: number
    top: number
  } | null>(null)
  const seekbarRef = useRef<HTMLDivElement | null>(null)
  const volbarRef = useRef<HTMLDivElement | null>(null)

  // Create playlist from payload if provided, otherwise use default playlist
  const playlist: PlaylistItem[] = useMemo(() => {
    const wmpPayload = payload as WMPPayload | undefined
    if (wmpPayload?.playlist && wmpPayload.playlist.length > 0) {
      // Use the playlist from file explorer or start menu (all files from documents)
      return wmpPayload.playlist
    }
    if (wmpPayload?.mediaPath) {
      // Legacy support: Create a playlist with just the file from the file explorer
      const isVideo = wmpPayload.type === 'video' || 
        wmpPayload.mediaPath.toLowerCase().endsWith('.mp4') || 
        wmpPayload.mediaPath.toLowerCase().endsWith('.avi') || 
        wmpPayload.mediaPath.toLowerCase().endsWith('.mov') || 
        wmpPayload.mediaPath.toLowerCase().endsWith('.wmv')
      
      return [
        {
          name: wmpPayload.fileName || 'Media File',
          src: wmpPayload.mediaPath,
          type: isVideo ? 'video' : 'audio',
        }
      ]
    }
    // Default playlist
    return [
    {
      name: "أغنية بداية المقاتل النبيل - سبيستون Spacetoon",
      src: "/songs/أغنية بداية المقاتل النبيل - سبيستون  Spacetoon.mp3",
      coverArt: "/songs/cover-art/أغنية بداية المقاتل النبيل - سبيستون  Spacetoon.jpg",
      type: 'audio'
    },
    {
      name: "Idaten jump song",
      src: "/songs/Idaten jump song.mp3",
      coverArt: "/songs/cover-art/Idaten jump song.jpg",
      type: 'audio'
    },
    {
      name: "ايرون كيد Iron Kid",
      src: "/songs/ايرون كيد Iron Kid.mp3",
      coverArt: "/songs/cover-art/ايرون كيد Iron Kid.jpg",
      type: 'audio'
    },
    {
      name: "أغنية أجنحة الكاندام - سبيستون Mobile Suit Gundam Wing Intro",
      src: "/songs/أغنية أجنحة الكاندام - سبيستون  Mobile Suit Gundam Wing Intro - Spacetoon.mp3",
      coverArt: "/songs/cover-art/أغنية أجنحة الكاندام - سبيستون  Mobile Suit Gundam Wing Intro.jpg",
      type: 'audio'
    },
    {
      name: "أغنية بداية الشبح - سبيستون Spacetoon",
      src: "/songs/أغنية بداية الشبح - سبيستون  Spacetoon.mp3",
      coverArt: "/songs/cover-art/أغنية بداية الشبح - سبيستون  Spacetoon.jpg",
      type: 'audio'
    },
    {
      name: "أغنية بداية سلام دانك - سبيستون Spacetoon",
      src: "/songs/أغنية بداية سلام دانك  - سبيستون  Spacetoon.mp3",
      coverArt: "/songs/cover-art/أغنية بداية سلام دانك  - سبيستون  Spacetoon.jpg",
      type: 'audio'
    },
    {
      name: "أغنية بداية عهد الأصدقاء - سبيستون Spacetoon",
      src: "/songs/أغنية بداية عهد الأصدقاء - سبيستون  Spacetoon.mp3",
      coverArt: "/songs/cover-art/أغنية بداية عهد الأصدقاء - سبيستون  Spacetoon.webp",
      type: 'audio'
    },
    {
      name: "أغنية بداية هزيم الرعد - سبيستون Spacetoon",
      src: "/songs/أغنية بداية هزيم الرعد  - سبيستون  Spacetoon.mp3",
      coverArt: "/songs/cover-art/أغنية بداية هزيم الرعد  - سبيستون  Spacetoon.jpg",
      type: 'audio'
    },
    {
      name: "أغنية بداية صانع السلام - سبيستون Spacetoon",
      src: "/videos/أغنية بداية صانع السلام - سبيستون 🎵 Spacetoon.mp4",
      type: 'video'
    }
    ]
  }, [payload])

  const visualizationNames: Record<VisualizationMode, string> = {
    'ocean-mist': 'Bars and waves: Ocean Mist',
    'fire-storm': 'Bars and waves: Fire Storm',
    'bars': 'Bars and waves: Bars',
    'cover-art': 'Visualizer: Cover art'
  }

  const visualizationModes: VisualizationMode[] = ['ocean-mist', 'fire-storm', 'bars', 'cover-art']

  // Helper function to detect if a file is a video based on extension
  const isVideoFile = (src: string): boolean => {
    const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov', '.avi', '.mkv', '.wmv', '.flv']
    const lowerSrc = src.toLowerCase()
    return videoExtensions.some(ext => lowerSrc.endsWith(ext))
  }

  // Get the current media element (audio or video)
  const getCurrentMediaElement = useCallback((): HTMLMediaElement | null => {
    const currentTrackData = playlist[currentTrack]
    if (!currentTrackData) return null
    
    const isVideo = currentTrackData.type === 'video' || isVideoFile(currentTrackData.src)
    return isVideo ? videoRef.current : audioRef.current
  }, [currentTrack, playlist])

  // Format time as MM:SS
  const formatTime = (seconds: number): string => {
    if (!isFinite(seconds) || isNaN(seconds)) return "00:00"
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // Update seek position and time as media plays
  useEffect(() => {
    const media = getCurrentMediaElement()
    if (!media) return

    const updateProgress = () => {
      if (media.duration && !isSeeking) {
        const percent = (media.currentTime / media.duration) * 100
        setSeekPosition(percent)
        setCurrentTime(media.currentTime)
      } else if (media.duration) {
        // Still update currentTime even when seeking, but not seekPosition
        setCurrentTime(media.currentTime)
      }
    }

    const handleEnded = () => {
      // Auto-play next track
      if (currentTrack < playlist.length - 1) {
        setCurrentTrack(currentTrack + 1)
        setIsPlaying(true) // Auto-play the next track
      } else {
        // Reached the end of playlist, stop playing
        setIsPlaying(false)
      }
    }

    media.addEventListener('timeupdate', updateProgress)
    media.addEventListener('ended', handleEnded)

    return () => {
      media.removeEventListener('timeupdate', updateProgress)
      media.removeEventListener('ended', handleEnded)
    }
  }, [currentTrack, playlist.length, isSeeking])

  // Handle play/pause
  useEffect(() => {
    const media = getCurrentMediaElement()
    if (!media) return

    const playMedia = async () => {
      // Set up audio context if not already set up
      if (!audioSetupCompleteRef.current) {
        await setupAudioContext()
      }
      
      // CRITICAL: Resume audio context FIRST - media won't play if context is suspended
      if (audioContextRef.current) {
        if (audioContextRef.current.state === 'suspended') {
          try {
            await audioContextRef.current.resume()
            // console.log('Audio context resumed, state:', audioContextRef.current.state)
          } catch (error) {
            // console.error('Error resuming audio context:', error)
          }
        } else {
          // console.log('Audio context state:', audioContextRef.current.state)
        }
      }
      
      // Ensure media is loaded
      if (media.readyState === 0 || media.readyState === 1) {
        // console.log('Media not ready, loading... readyState:', media.readyState)
        media.load()
        
        // Wait for media to be ready
        await new Promise<void>((resolve) => {
          const timeout = setTimeout(() => {
            media.removeEventListener('canplay', onCanPlay)
            media.removeEventListener('loadeddata', onLoadedData)
            // console.warn('Media loading timeout')
            resolve()
          }, 10000)
          
          const onCanPlay = () => {
            clearTimeout(timeout)
            media.removeEventListener('canplay', onCanPlay)
            media.removeEventListener('loadeddata', onLoadedData)
            // console.log('Media can play, readyState:', media.readyState)
            resolve()
          }
          
          const onLoadedData = () => {
            clearTimeout(timeout)
            media.removeEventListener('canplay', onCanPlay)
            media.removeEventListener('loadeddata', onLoadedData)
            // console.log('Media loaded, readyState:', media.readyState)
            resolve()
          }
          
          if (media.readyState >= 2) {
            clearTimeout(timeout)
            resolve()
          } else {
            media.addEventListener('canplay', onCanPlay, { once: true })
            media.addEventListener('loadeddata', onLoadedData, { once: true })
          }
        })
      }
      
      // Now try to play
      try {
        // console.log('Attempting to play media, readyState:', media.readyState)
        await media.play()
        // console.log('Media playing successfully')
      } catch (error) {
        // console.error('Error playing media:', error)
        // console.log('Media state:', {
        //   paused: media.paused,
        //   readyState: media.readyState,
        //   src: media.src,
        //   error: (media as HTMLAudioElement).error,
        //   volume: media.volume,
        //   muted: media.muted,
        //   contextState: audioContextRef.current?.state
        // })
      }
    }

    if (isPlaying) {
      playMedia()
    } else {
      media.pause()
    }
  }, [isPlaying, currentTrack])

  // Handle mute
  useEffect(() => {
    const media = getCurrentMediaElement()
    if (!media) return
    media.muted = isMuted
  }, [isMuted, currentTrack])

  // Handle volume
  useEffect(() => {
    const media = getCurrentMediaElement()
    if (!media) return
    media.volume = volume / 100
  }, [volume, currentTrack])

  // Load cover art from external files or detect video
  useEffect(() => {
    const currentTrackData = playlist[currentTrack]
    if (!currentTrackData) return

    const isVideo = currentTrackData.type === 'video' || isVideoFile(currentTrackData.src)
    
    if (isVideo) {
      // For video files, use the video itself as "cover art"
      coverArtRef.current = currentTrackData.src
      setCoverArtUrl(null) // No static image
      coverArtImageRef.current = null
      // Set cover art as default visualization for videos
      setVisualizationMode('cover-art')
    } else if (currentTrackData?.coverArt) {
      // Use the cover art path from the playlist for audio files
      setCoverArtUrl(currentTrackData.coverArt)
      coverArtRef.current = currentTrackData.coverArt
      // Set cover art as default visualization if it exists
      setVisualizationMode('cover-art')
    } else {
      // No cover art available
      coverArtRef.current = null
      coverArtImageRef.current = null
      setCoverArtUrl(null)
      // Switch back to default visualization if no cover art
      setVisualizationMode('ocean-mist')
    }
  }, [currentTrack, playlist])

  // Load cover art image when URL changes
  useEffect(() => {
    if (coverArtUrl) {
      const img = new Image()
      img.onload = () => {
        coverArtImageRef.current = img
      }
      img.onerror = () => {
        // console.error('Failed to load cover art:', coverArtUrl)
        coverArtImageRef.current = null
      }
      img.crossOrigin = 'anonymous'
      img.src = coverArtUrl
    } else {
      coverArtImageRef.current = null
    }
  }, [coverArtUrl])

  // Auto-play when a file is opened from file explorer or start menu
  useEffect(() => {
    const wmpPayload = payload as WMPPayload | undefined
    if (wmpPayload?.playlist && wmpPayload.playlist.length > 0 && playlist.length > 0) {
      // Set the starting track (the clicked file, or first if not specified)
      const startIndex = wmpPayload.startIndex !== undefined ? wmpPayload.startIndex : 0
      setCurrentTrack(startIndex)
      // Auto-play the file
      setIsPlaying(true)
    }
  }, [payload, playlist.length])

  // Set up Web Audio API for visualization (only after user interaction)
  const setupAudioContext = async () => {
    const media = getCurrentMediaElement()
    const canvas = canvasRef.current
    if (!media || !canvas || audioSetupCompleteRef.current) return

    try {
      // Create AudioContext and AnalyserNode
      const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const audioContext = new AudioContextClass()
      const analyser = audioContext.createAnalyser()
      
      // Try to create source, but handle case where media element is already connected
      let source: MediaElementAudioSourceNode
      try {
        source = audioContext.createMediaElementSource(media)
        sourceRef.current = source
      } catch (sourceError) {
        // If media element is already connected, we can't create a new source
        if (sourceError instanceof Error && sourceError.name === 'InvalidStateError') {
          // console.warn('Media element already connected, skipping visualization setup')
          try {
            analyser.disconnect()
            if (audioContext.state !== 'closed') {
              audioContext.close().catch(() => {})
            }
          } catch {
            // Ignore cleanup errors
          }
          audioSetupCompleteRef.current = true
          return
        }
        throw sourceError
      }

      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.8
      source.connect(analyser)
      analyser.connect(audioContext.destination)

      audioContextRef.current = audioContext
      analyserRef.current = analyser
      audioSetupCompleteRef.current = true

      // CRITICAL: Resume audio context - browsers start it suspended
      if (audioContext.state === 'suspended') {
        await audioContext.resume()
        // console.log('Audio context resumed on setup, state:', audioContext.state)
      } else {
        // console.log('Audio context already running, state:', audioContext.state)
      }
    } catch (error) {
      // console.error('Error setting up audio context:', error)
      audioSetupCompleteRef.current = false
    }
  }

  // Set up audio context on first user interaction
  useEffect(() => {
    const media = getCurrentMediaElement()
    if (!media) return

    const handleFirstInteraction = async () => {
      await setupAudioContext()
      // Remove listeners after first interaction
      media.removeEventListener('play', handleFirstInteraction)
      document.removeEventListener('click', handleFirstInteraction)
      document.removeEventListener('keydown', handleFirstInteraction)
    }

    // Set up on first play attempt or user interaction
    media.addEventListener('play', handleFirstInteraction, { once: true })
    document.addEventListener('click', handleFirstInteraction, { once: true })
    document.addEventListener('keydown', handleFirstInteraction, { once: true })

    return () => {
      media.removeEventListener('play', handleFirstInteraction)
      document.removeEventListener('click', handleFirstInteraction)
      document.removeEventListener('keydown', handleFirstInteraction)
    }
  }, [currentTrack])

  // Visualizer animation loop
  useEffect(() => {
    const canvas = canvasRef.current
    const analyser = analyserRef.current
    if (!canvas) return
    
    // For cover art mode, we don't need analyser
    if (visualizationMode === 'cover-art') {
      // Cover art will be drawn in the loop below
    } else if (!analyser) {
      // For other modes, we need analyser - if not available, just show black
      return
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const bufferLength = analyser ? analyser.frequencyBinCount : 256
    const dataArray = analyser ? new Uint8Array(bufferLength) : new Uint8Array(256)
    const timeDataArray = analyser ? new Uint8Array(bufferLength) : new Uint8Array(256)

    const draw = () => {
      animationFrameRef.current = requestAnimationFrame(draw)

      // Clear canvas
      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Check if current track is a video
      const currentTrackData = playlist[currentTrack]
      const isVideo = currentTrackData?.type === 'video' || (currentTrackData?.src && isVideoFile(currentTrackData.src))
      
      if (visualizationMode === 'cover-art') {
        // For video files, the video element itself is shown (handled in JSX)
        // For audio files with cover art, draw the image
        if (isVideo) {
          // Video is handled by the video element, just clear canvas
          return
        } else if (coverArtImageRef.current) {
          // Draw cover art with object-contain behavior (maintain aspect ratio)
          const img = coverArtImageRef.current
          
          // Get actual displayed canvas dimensions (may differ from width/height attributes if CSS scales it)
          const displayWidth = canvas.clientWidth || canvas.width
          const displayHeight = canvas.clientHeight || canvas.height
          
          // Ensure canvas internal resolution matches display size for crisp rendering
          if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
            canvas.width = displayWidth
            canvas.height = displayHeight
          }
          
          // Get image natural dimensions (actual image file dimensions)
          const imgWidth = img.naturalWidth || img.width
          const imgHeight = img.naturalHeight || img.height
          
          if (imgWidth > 0 && imgHeight > 0 && img.complete) {
            // Calculate aspect ratios
            const imgAspect = imgWidth / imgHeight
            const canvasAspect = displayWidth / displayHeight
            
            let drawWidth: number
            let drawHeight: number
            let drawX: number
            let drawY: number
            
            // Calculate dimensions to fit within canvas while maintaining aspect ratio (object-contain)
            if (imgAspect > canvasAspect) {
              // Image is wider relative to canvas - fit to canvas width
              drawWidth = displayWidth
              drawHeight = displayWidth / imgAspect
              drawX = 0
              drawY = (displayHeight - drawHeight) / 2
            } else {
              // Image is taller relative to canvas - fit to canvas height
              drawWidth = displayHeight * imgAspect
              drawHeight = displayHeight
              drawX = (displayWidth - drawWidth) / 2
              drawY = 0
            }
            
            // Draw the image centered with proper aspect ratio
            ctx.drawImage(
              img,
              0, 0, imgWidth, imgHeight,  // Source: entire image at natural size
              drawX, drawY, drawWidth, drawHeight  // Destination: scaled to fit, maintaining aspect ratio
            )
          }
        }
        return
      }

      if (analyser) {
        if (isPlaying) {
          analyser.getByteFrequencyData(dataArray)
          analyser.getByteTimeDomainData(timeDataArray)
        } else {
          // When paused, fade out gradually
          dataArray.fill(0)
          timeDataArray.fill(128)
        }
      } else {
        // No analyser available (visualization setup failed), just show black
        // Note: cover-art mode is already handled above, so we only reach here for other modes
        return
      }

      const barCount = 64
      const barWidth = canvas.width / barCount
      const barSpacing = 1
      const actualBarWidth = barWidth - barSpacing

      if (visualizationMode === 'ocean-mist') {
        // Ocean Mist: Bars with wave effect
        for (let i = 0; i < barCount; i++) {
          const dataIndex = Math.floor((i / barCount) * bufferLength)
          const barHeight = (dataArray[dataIndex] / 255) * canvas.height * 0.8
          const waveOffset = Math.sin((Date.now() / 1000) * 2 + i * 0.1) * 5

          if (barHeight > 0) {
            const gradient = ctx.createLinearGradient(
              i * barWidth,
              canvas.height - barHeight + waveOffset,
              i * barWidth,
              canvas.height
            )
            gradient.addColorStop(0, '#4a9eff')
            gradient.addColorStop(0.5, '#00d4ff')
            gradient.addColorStop(1, '#0066cc')

            ctx.fillStyle = gradient
            ctx.fillRect(
              i * barWidth + barSpacing / 2,
              canvas.height - barHeight + waveOffset,
              actualBarWidth,
              barHeight
            )
          }
        }
      } else if (visualizationMode === 'fire-storm') {
        // Fire Storm: Fire-like visualization
        for (let i = 0; i < barCount; i++) {
          const dataIndex = Math.floor((i / barCount) * bufferLength)
          const barHeight = (dataArray[dataIndex] / 255) * canvas.height * 0.9
          const intensity = dataArray[dataIndex] / 255

          if (barHeight > 0) {
            const gradient = ctx.createLinearGradient(
              i * barWidth,
              canvas.height - barHeight,
              i * barWidth,
              canvas.height
            )
            gradient.addColorStop(0, `rgba(255, ${Math.floor(200 * intensity)}, 0, 1)`)
            gradient.addColorStop(0.5, `rgba(255, ${Math.floor(100 * intensity)}, 0, 1)`)
            gradient.addColorStop(1, `rgba(200, 0, 0, ${intensity})`)

            ctx.fillStyle = gradient
            ctx.fillRect(
              i * barWidth + barSpacing / 2,
              canvas.height - barHeight,
              actualBarWidth,
              barHeight
            )

            // Add flame effect
            ctx.fillStyle = `rgba(255, ${Math.floor(150 * intensity)}, 0, ${intensity * 0.5})`
            ctx.beginPath()
            ctx.arc(
              i * barWidth + barWidth / 2,
              canvas.height - barHeight,
              barWidth / 2,
              0,
              Math.PI * 2
            )
            ctx.fill()
          }
        }
      } else if (visualizationMode === 'bars') {
        // Simple bars
        for (let i = 0; i < barCount; i++) {
          const dataIndex = Math.floor((i / barCount) * bufferLength)
          const barHeight = (dataArray[dataIndex] / 255) * canvas.height * 0.8

          if (barHeight > 0) {
            const gradient = ctx.createLinearGradient(
              i * barWidth,
              canvas.height - barHeight,
              i * barWidth,
              canvas.height
            )
            gradient.addColorStop(0, '#00aaff')
            gradient.addColorStop(0.5, '#0088ff')
            gradient.addColorStop(1, '#0066cc')

            ctx.fillStyle = gradient
            ctx.fillRect(
              i * barWidth + barSpacing / 2,
              canvas.height - barHeight,
              actualBarWidth,
              barHeight
            )
          }
        }
      }
    }

    // Start the animation loop
    draw()

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [isPlaying, visualizationMode, currentTrack, playlist])

  // Load new track when currentTrack changes
  useEffect(() => {
    const currentTrackData = playlist[currentTrack]
    if (!currentTrackData) return

    // Determine which element to use
    const isVideo = currentTrackData.type === 'video' || isVideoFile(currentTrackData.src)
    
    // Pause and reset the element we're NOT using
    if (isVideo) {
      // Using video, pause audio
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.currentTime = 0
      }
    } else {
      // Using audio, pause video
      if (videoRef.current) {
        videoRef.current.pause()
        videoRef.current.currentTime = 0
      }
    }
    
    const media = isVideo ? videoRef.current : audioRef.current
    
    if (!media) {
      // Wait a bit for React to render the element
      const timeout = setTimeout(() => {
        const mediaAfterRender = isVideo ? videoRef.current : audioRef.current
        if (mediaAfterRender) {
          mediaAfterRender.src = currentTrackData.src
          mediaAfterRender.load()
          if (isPlaying) {
            mediaAfterRender.play().catch(() => {})
          }
        }
      }, 100)
      return () => clearTimeout(timeout)
    }
    
    const loadAndPlay = async () => {
      // Set the src explicitly to ensure it's updated
      const fullSrc = currentTrackData.src
      // console.log('Loading track:', currentTrackData.name, 'isVideo:', isVideo, 'src:', fullSrc)
      if (media.src !== fullSrc) {
        // console.log('Updating media src from', media.src, 'to', fullSrc)
        media.src = fullSrc
      }
      
      // For video elements, ensure they're visible (some browsers require this for playback)
      if (isVideo && videoRef.current) {
        const currentTrackDataForDisplay = playlist[currentTrack]
        const shouldShowVideo = currentTrackDataForDisplay?.type === 'video' || (currentTrackDataForDisplay?.src && isVideoFile(currentTrackDataForDisplay.src))
        if (shouldShowVideo && visualizationMode === 'cover-art') {
          videoRef.current.style.display = 'block'
          // console.log('Video element made visible')
        }
      }
      
      // CRITICAL: Resume audio context FIRST
      if (audioContextRef.current) {
        if (audioContextRef.current.state === 'suspended') {
          try {
            await audioContextRef.current.resume()
            // console.log('Audio context resumed on track change, state:', audioContextRef.current.state)
          } catch (error) {
            // console.error('Error resuming audio context on track change:', error)
          }
        }
      }
      
      media.load()
      
      // Wait for media to be ready
      await new Promise<void>((resolve) => {
        if (media.readyState >= 2) {
          resolve()
        } else {
          const timeout = setTimeout(() => {
            media.removeEventListener('loadeddata', onLoadedData)
            media.removeEventListener('canplay', onCanPlay)
            // console.warn('Media loading timeout on track change')
            resolve()
          }, 10000)
          
          const onLoadedData = () => {
            clearTimeout(timeout)
            media.removeEventListener('loadeddata', onLoadedData)
            media.removeEventListener('canplay', onCanPlay)
            resolve()
          }
          
          const onCanPlay = () => {
            clearTimeout(timeout)
            media.removeEventListener('loadeddata', onLoadedData)
            media.removeEventListener('canplay', onCanPlay)
            resolve()
          }
          
          media.addEventListener('loadeddata', onLoadedData, { once: true })
          media.addEventListener('canplay', onCanPlay, { once: true })
        }
      })
      
      // Auto-play when track changes
      if (isPlaying) {
        try {
          // console.log('Auto-playing after track change, readyState:', media.readyState, 'src:', media.src)
          await media.play()
          // console.log('Auto-play successful')
        } catch (error) {
          // console.error('Error playing media after track change:', error)
        }
      }
    }
    
    loadAndPlay()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack]) // Only reload when track changes, not when play/pause state changes

  const handlePlayPause = async () => {
    // Set up audio context if not already set up (on first user interaction)
    if (!audioSetupCompleteRef.current) {
      await setupAudioContext()
    }
    
    // Ensure audio context is resumed on user interaction (required by browsers)
    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      try {
        await audioContextRef.current.resume()
        // console.log('Audio context resumed on play button')
      } catch (error) {
        // console.error('Error resuming audio context:', error)
      }
    }
    
    setIsPlaying(!isPlaying)
  }

  const handleStop = () => {
    const media = getCurrentMediaElement()
    if (media) {
      media.pause()
      media.currentTime = 0
      setIsPlaying(false)
    }
  }

  const calculateSeekPosition = (clientX: number) => {
    const media = getCurrentMediaElement()
    const seekBar = seekbarRef.current
    if (!media || !seekBar || !media.duration) return

    const rect = seekBar.getBoundingClientRect()
    const clickX = clientX - rect.left
    const percent = Math.max(0, Math.min(100, (clickX / rect.width) * 100))
    const newTime = (percent / 100) * media.duration

    return { percent, newTime }
  }

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const result = calculateSeekPosition(e.clientX)
    if (!result) return

    const media = getCurrentMediaElement()
    if (!media) return

    media.currentTime = result.newTime
    setSeekPosition(result.percent)
  }

  const handleSeekMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsSeeking(true)
    const result = calculateSeekPosition(e.clientX)
    if (result) {
      const media = getCurrentMediaElement()
      if (media) {
        media.currentTime = result.newTime
      }
      setSeekPosition(result.percent)
    }
  }

  useEffect(() => {
    if (!isSeeking) return

    const handleMouseMove = (e: MouseEvent) => {
      const result = calculateSeekPosition(e.clientX)
      if (result) {
        const media = getCurrentMediaElement()
        if (media) {
          media.currentTime = result.newTime
        }
        setSeekPosition(result.percent)
      }
    }

    const handleMouseUp = () => {
      setIsSeeking(false)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isSeeking])

  const calculateVolumePosition = (clientX: number) => {
    const volBar = volbarRef.current
    if (!volBar) return

    const rect = volBar.getBoundingClientRect()
    const clickX = clientX - rect.left
    const percent = Math.max(0, Math.min(100, (clickX / rect.width) * 100))
    return percent
  }

  const handleVolumeChange = (e: React.MouseEvent<HTMLDivElement>) => {
    const percent = calculateVolumePosition(e.clientX)
    if (percent !== undefined) {
      setVolume(percent)
    }
  }

  const handleVolumeMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsVolumeDragging(true)
    const percent = calculateVolumePosition(e.clientX)
    if (percent !== undefined) {
      setVolume(percent)
    }
  }

  const handleFullscreen = async () => {
    const target = playbackContainerRef.current
    if (!target) return

    try {
      if (!document.fullscreenElement) {
        if (target.requestFullscreen) {
          await target.requestFullscreen()
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen()
      }
    } catch (error) {
      // console.error('Fullscreen toggle failed:', error)
    }
  }

  const handleRewind = () => {
    const media = getCurrentMediaElement()
    if (media && media.currentTime > 3) {
      media.currentTime = 0
      return
    }
    const prevTrack = Math.max(0, currentTrack - 1)
    setCurrentTrack(prevTrack)
    setIsPlaying(true)
  }

  const handleFastForward = () => {
    const media = getCurrentMediaElement()
    if (media && media.duration && media.currentTime < media.duration - 3) {
      media.currentTime = Math.min(media.duration, media.currentTime + 5)
      return
    }
    const nextTrack = Math.min(playlist.length - 1, currentTrack + 1)
    setCurrentTrack(nextTrack)
    setIsPlaying(true)
  }

  useEffect(() => {
    if (!isVolumeDragging) return

    const handleMouseMove = (e: MouseEvent) => {
      const percent = calculateVolumePosition(e.clientX)
      if (percent !== undefined) {
        setVolume(percent)
      }
    }

    const handleMouseUp = () => {
      setIsVolumeDragging(false)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isVolumeDragging])

  const handleNextVisualization = () => {
    const currentIndex = visualizationModes.indexOf(visualizationMode)
    const nextIndex = (currentIndex + 1) % visualizationModes.length
    setVisualizationMode(visualizationModes[nextIndex])
  }

  const handlePrevVisualization = () => {
    const currentIndex = visualizationModes.indexOf(visualizationMode)
    const prevIndex = (currentIndex - 1 + visualizationModes.length) % visualizationModes.length
    setVisualizationMode(visualizationModes[prevIndex])
  }

  const handleMenuClick = (menuId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setActiveMenu(activeMenu === menuId ? null : menuId)
  }

  const handleMenuAction = (action?: string) => {
    if (!action) return
    setActiveMenu(null)
    switch (action) {
      case "open-media-files":
        // console.info("Open Media File(s)... not implemented")
        break
      case "clear-playlist":
        // console.info("Clear Current Playlist not implemented")
        break
      case "exit-wmp":
        closeWindow(windowId)
        break
      default:
        break
    }
  }

  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const window = getActiveWindow()
    if (!window || window.id !== windowId || window.maximized) return

    setIsResizing(true)
    const rect = (e.currentTarget as HTMLElement).closest('.app-window')?.getBoundingClientRect()
    if (rect && window) {
      resizeStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        width: window.width,
        height: window.height,
        left: window.x,
        top: window.y,
      }
    }
  }

  useEffect(() => {
    if (!isResizing || !resizeStartRef.current) return

    const handleMouseMove = (e: MouseEvent) => {
      if (!resizeStartRef.current) return

      const deltaX = e.clientX - resizeStartRef.current.x
      const deltaY = e.clientY - resizeStartRef.current.y
      const MIN_WIDTH = 480
      const MIN_HEIGHT = 540

      const newWidth = Math.max(MIN_WIDTH, resizeStartRef.current.width + deltaX)
      const newHeight = Math.max(MIN_HEIGHT, resizeStartRef.current.height + deltaY)

      updateWindowSize(windowId, newWidth, newHeight)
    }

    const handleMouseUp = () => {
      setIsResizing(false)
      resizeStartRef.current = null
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing, windowId, updateWindowSize])

  // Close menu when clicking outside
  useEffect(() => {
    if (!activeMenu) return

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      const menuElement = target.closest('.appmenus')
      if (!menuElement) {
        setActiveMenu(null)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [activeMenu])

  return (
    <appcontentholder className={frameHidden ? 'frame-hidden framehidden' : ''}>
      <app className={`wmp ${frameHidden ? 'frame-hidden framehidden' : ''} ${isSmallScreen || navCollapsed ? 'collapsed' : ''}`}>
        {!frameHidden && (
        <appnavigation className="rich">
          <ul className="appmenus">
          <li 
            id="wmp-file-menu"
            onClick={(e) => handleMenuClick('file', e)}
          >
            File
            <ul className={`submenu ${activeMenu === 'file' ? 'visible' : ''}`}>
              <li data-action="open-media-files" onClick={() => handleMenuAction("open-media-files")}>
                <span>Open Media File(s)...</span>
              </li>
              <li className="divider"></li>
              <li data-action="clear-playlist" onClick={() => handleMenuAction("clear-playlist")}>
                <span>Clear Current Playlist</span>
              </li>
              <li className="divider"></li>
              <li data-action="exit-wmp" onClick={() => handleMenuAction("exit-wmp")}>
                <span>Exit</span>
              </li>
            </ul>
          </li>
          <li 
            id="viewmenu" 
            title="Change WMP Appearance"
            onClick={(e) => handleMenuClick('view', e)}
          >
            View
            <ul className={`submenu ${activeMenu === 'view' ? 'visible' : ''}`}>
              <li className="disabled">
                <span>Now Playing</span>
              </li>
              <li className="disabled">
                <span>Skin Chooser</span>
              </li>
              <li className="disabled">
                <span>Visualizations</span>
              </li>
              <li className="divider"></li>
              <li className="disabled">
                <span>Full Screen</span>
              </li>
            </ul>
          </li>
          <li 
            title="Not Implemented"
            onClick={(e) => handleMenuClick('play', e)}
          >
            Play
            <ul className={`submenu ${activeMenu === 'play' ? 'visible' : ''}`}>
              <li className="disabled">
                <span>Play</span>
              </li>
              <li className="disabled">
                <span>Pause</span>
              </li>
              <li className="disabled">
                <span>Stop</span>
              </li>
              <li className="divider"></li>
              <li className="disabled">
                <span>Previous</span>
              </li>
              <li className="disabled">
                <span>Next</span>
              </li>
              <li className="divider"></li>
              <li className="disabled">
                <span>Shuffle</span>
              </li>
              <li className="disabled">
                <span>Repeat</span>
              </li>
            </ul>
          </li>
          <li 
            title="Not Implemented"
            onClick={(e) => handleMenuClick('tools', e)}
          >
            Tools
            <ul className={`submenu ${activeMenu === 'tools' ? 'visible' : ''}`}>
              <li className="disabled">
                <span>Download</span>
              </li>
              <li className="disabled">
                <span>License Acquisition...</span>
              </li>
              <li className="divider"></li>
              <li className="disabled">
                <span>Options...</span>
              </li>
            </ul>
          </li>
          <li 
            id="helpmenu"
            onClick={(e) => handleMenuClick('help', e)}
          >
            Help
            <ul className={`submenu ${activeMenu === 'help' ? 'visible' : ''}`}>
              <li className="disabled">
                <span>Help Topics</span>
              </li>
              <li className="divider"></li>
              <li className="disabled">
                <span>Check for Player Updates...</span>
              </li>
              <li className="divider"></li>
              <li className="disabled">
                <span>About Windows Media Player</span>
              </li>
            </ul>
          </li>
        </ul>
        <div className="navflag"></div>
      </appnavigation>
        )}
      <wmpmainframe>
                <wmpcolorifier>
                <div className="shapeshader hideable" id="topleft">
                    <div className="wmpshape"></div>
                </div>
                <div className="wmpshapeholder hideable" id="topleft">
                    <div className="wmpshape"></div>
                </div>
                <div className="shapeshader" id="topright">
                    <div className="wmpshape"></div>
                </div>
                <div className="wmpshapeholder" id="topright">
                    <div className="wmpshape"></div>
                    <select className="hasicons" id="playlistselector" title="Current Playlist">
                        <option id="wmp-currentplaylist-option"><img src="/assets/gui/media-player/wmskin.png" />Current Playlist</option>
                    </select>
                    <div id="windowcontrols">
                        <div 
                          id="minimize" 
                          title="Minimize" 
                          onClick={() => minimizeWindow(windowId)}
                          onTouchStart={(e) => {
                            e.preventDefault();
                            minimizeWindow(windowId);
                          }}
                        >_</div>
                        <div
                          id="maximize"
                          title={(getActiveWindow()?.id === windowId && getActiveWindow()?.maximized) ? "Restore" : "Maximize"}
                          onClick={() => {
                            const win = getActiveWindow()
                            if (win?.id === windowId && win.maximized) {
                              restoreWindow(windowId)
                            } else {
                              maximizeWindow(windowId)
                            }
                          }}
                          onTouchStart={(e) => {
                            e.preventDefault();
                            const win = getActiveWindow()
                            if (win?.id === windowId && win.maximized) {
                              restoreWindow(windowId)
                            } else {
                              maximizeWindow(windowId)
                            }
                          }}
                        >🗖</div>
                        <div 
                          id="close" 
                          title="Close" 
                          onClick={() => closeWindow(windowId)}
                          onTouchStart={(e) => {
                            e.preventDefault();
                            closeWindow(windowId);
                          }}
                        >✕</div>
                    </div>
                </div>
                <div className="shapeshader hideable" id="bottomleft">
                    <div className="wmpshape"></div>
                </div>
                <div className="wmpshapeholder hideable" id="bottomleft">
                    <div className="wmpshape"></div>
                </div>
                        <div id="brand"><img src="/assets/gui/media-player/xplogo_small.png" /></div>
                <div className="shapeshader" id="ctrlleft">
                    <div className="wmpshape"></div>
                </div>  
                <div className="wmpshapeholder" id="ctrlleft">
                    <div className="wmpshape"></div>
                </div>
                <div className="shapeshader" id="ctrlmid">
                    <div className="wmpshape"></div>
                </div>
                <div className="wmpshapeholder" id="ctrlmid">
                    <div className="wmpshape"></div>
                </div>
                <div className="shapeshader" id="ctrlright">
                    <div className="wmpshape"></div>
                </div>
                <div className="wmpshapeholder" id="ctrlright">
                    <div className="wmpshape"></div>
                </div>
                <div id="navcollapsed"></div>
                <div id="nav" className={navCollapsed ? 'hideable' : 'hideable'}>
                    <div id="nowplaying" className="navitem expands selected">Now Playing<div className="expander"></div></div>
                    <div id="skins" className="navitem">Skin Chooser</div>
                    <div id="guide" className="navitem">Media Guide</div>
                    <div id="rip" className="navitem">Copy from CD</div>
                    <div id="library" className="navitem">Media Library</div>
                    <div id="radio" className="navitem">Radio Tuner</div>
                    <div id="burn" className="navitem">Copy to CD or Device</div>
                    <div id="premium" className="navitem expands">Premium Services<div className="expander"></div></div>

                    <div id="brand"><img src="/assets/gui/media-player/xplogo_small.png" /    ></div>
                </div>
                <div 
                  id="navtoggle" 
                  title="Toggle Navigation Pane" 
                  onClick={() => {
                    // Don't allow expanding nav on small screens
                    if (!isSmallScreen) {
                      setNavCollapsed(!navCollapsed)
                    }
                  }}
                  style={{ cursor: isSmallScreen ? 'not-allowed' : 'pointer', opacity: isSmallScreen ? 0.5 : 1 }}
                >
                  <div id="arrow" className={navCollapsed ? 'collapsed' : ''}>&gt;</div>
                </div>
                <div id="topmetal" className="wmp-drag-handle">
                    <div className="metaledge left"></div>
                    <fnbutton 
                      id="toggleUIFrame" 
                      className={frameHidden ? 'active' : ''} 
                      title="Show/Hide Menu Bar and Frame"
                      onClick={() => {
                        const newFrameHidden = !frameHidden
                        setFrameHidden(newFrameHidden)
                        // Update window property to hide/show title bar and resizers
                        updateWindowProperty(windowId, 'hideFrame', newFrameHidden)
                      }}
                    ></fnbutton>
                    <div className="metaledge right"></div>
                    <fnbutton id="shuffle" title="Shuffle (Not Implemented)"></fnbutton>
                    <fnbutton id="equalizer" title="Equalizer (Not Implemented)"></fnbutton>
                    
                </div>
                <div id="tinyblue"></div>
                <div id="sidemetal">
                    <div className="metaledge top"></div>
                </div>
                <div id="lowermetal">
                    <div className="metaledge left"></div>
                    <fnbutton id="colorswitch" title="Cycle Color Scheme"></fnbutton>
                    <fnbutton id="skinmode" title="Switch to Skin Mode (Mini Player)"></fnbutton>
                </div>
                <div id="cornermetal">
                    <div 
                      id="wmpresizer" 
                      style={{ cursor: frameHidden ? 'nwse-resize' : 'default' }}
                      onMouseDown={frameHidden ? handleResizeStart : undefined}
                    ></div>
                </div>
                <wmpcontent className={playlistVisible ? '' : 'playlisthidden'}>
                    <audio
                      ref={audioRef}
                      src={playlist[currentTrack]?.src}
                      preload="metadata"
                      crossOrigin="anonymous"
                      style={{ display: 'none' }}
                    />
                    <div id="playbackcontainer" ref={playbackContainerRef}>
                        <span id="artistname"></span>
                        <span id="songname">{playlist[currentTrack]?.name || ''}</span>
                        <video
                          ref={videoRef}
                          src={playlist[currentTrack]?.src}
                          preload="metadata"
                          crossOrigin="anonymous"
                          playsInline
                          id="videoelement"
                          style={{ 
                            display: (() => {
                              const currentTrackData = playlist[currentTrack]
                              const isVideo = currentTrackData?.type === 'video' || (currentTrackData?.src && isVideoFile(currentTrackData.src))
                              return (isVideo && visualizationMode === 'cover-art') ? 'block' : 'none'
                            })(),
                            width: 'calc(100% - 6px)',
                            height: 'calc(100% - 70px)',
                            left: '3px',
                            top: '46px',
                            position: 'absolute',
                            objectFit: 'contain',
                            pointerEvents: 'none'
                          }}
                          width="344"
                          height="386"
                        />
                        <canvas 
                          ref={canvasRef} 
                          id="visualizer" 
                          width="344" 
                          height="386" 
                          style={{ 
                            display: (() => {
                              const currentTrackData = playlist[currentTrack]
                              const isVideo = currentTrackData?.type === 'video' || (currentTrackData?.src && isVideoFile(currentTrackData.src))
                              return (isVideo && visualizationMode === 'cover-art') ? 'none' : 'block'
                            })()
                          }} 
                        ></canvas>
                        <div id="viscontrols">
                            <fnbutton id="visgroups" title="Cycle Visualization Group (Not Implemented)"><buttonbody></buttonbody></fnbutton>
                            <fnbutton id="prevvis" title="Previous Visualization" onClick={handlePrevVisualization}><buttonbody></buttonbody></fnbutton>
                            <fnbutton id="nextvis" title="Next Visualization" onClick={handleNextVisualization}><buttonbody></buttonbody></fnbutton>
                            <span id="visName">{visualizationNames[visualizationMode]}</span>
                            <fnbutton 
                              id="playlisttoggle" 
                              className={playlistVisible ? 'active' : ''} 
                              title="Show/Hide Playlist"
                              onClick={() => setPlaylistVisible(!playlistVisible)}
                            >
                              <buttonbody></buttonbody>
                            </fnbutton>
                            <fnbutton id="fullscreen" title="Toggle Fullscreen Visualization/Video" onClick={handleFullscreen}><buttonbody></buttonbody></fnbutton>
                        </div>
                    </div>
                    <div id="playlistcontainer">
                      <ul>
                        {playlist.map((track, index) => (
                          <li 
                            key={index}
                            data-index={index}
                            className={currentTrack === index ? 'selected' : ''}
                            onClick={() => {
                              setCurrentTrack(index)
                              setIsPlaying(true)
                            }}
                          >
                            {track.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div id="statusbar">
                      <span id="info">Playing: {playlist[currentTrack]?.name || ''}</span>
                    </div>
                </wmpcontent>
                <playbackcontrols>
                    <div id="rewind" title="Rewind (Previous Track)" onClick={handleRewind}></div>
                    <div 
                      id="seekbar" 
                      ref={seekbarRef}
                      onClick={handleSeek}
                      onMouseDown={handleSeekMouseDown}
                      style={{ cursor: 'pointer', userSelect: 'none' }}
                    >
                        <div id="seekbg"></div>
                        <div id="seekfill" style={{ width: `${seekPosition}%` }}></div>
                        <div id="seekpointer" style={{ left: `${seekPosition}%` }}></div>
                    </div>
                    <div id="ffwd" title="Fast Forward (Next Track)" onClick={handleFastForward}></div>
                    <fnbutton 
                      id="playpause" 
                      title="Play/Pause" 
                      className={isPlaying ? 'playing' : ''}
                      onClick={handlePlayPause}
                    >
                      <buttonbody></buttonbody>
                    </fnbutton>
                    <fnbutton id="stop" title="Stop" onClick={handleStop}>
                      <buttonbody></buttonbody>
                    </fnbutton>
                    <fnbutton 
                      id="prev" 
                      title="Previous Track"
                      onClick={() => {
                        const prevTrack = Math.max(0, currentTrack - 1)
                        setCurrentTrack(prevTrack)
                        setIsPlaying(true)
                      }}
                    >
                      <buttonbody></buttonbody>
                    </fnbutton>
                    <fnbutton 
                      id="next" 
                      title="Next Track"
                      onClick={() => {
                        const nextTrack = Math.min(playlist.length - 1, currentTrack + 1)
                        setCurrentTrack(nextTrack)
                        setIsPlaying(true)
                      }}
                    >
                      <buttonbody></buttonbody>
                    </fnbutton>
                    <fnbutton 
                      id="mute" 
                      title="Mute/Unmute"
                      className={isMuted ? 'active' : ''}
                      onClick={() => setIsMuted(!isMuted)}
                    >
                      <buttonbody></buttonbody>
                    </fnbutton>
                    <div 
                      id="volbar" 
                      ref={volbarRef}
                      onClick={handleVolumeChange}
                      onMouseDown={handleVolumeMouseDown}
                      style={{ cursor: 'pointer', userSelect: 'none' }}
                    >
                        <div id="volbg"></div>
                        <div id="volfill" style={{ width: `${volume}%` }}></div>
                        <div id="volpointer" style={{ left: `${volume}%` }}></div>
                    </div>
                </playbackcontrols>
                <div id="progress">{formatTime(currentTime)}</div>
                </wmpcolorifier>
            </wmpmainframe>
       
      </app>
    </appcontentholder>
  )
}
