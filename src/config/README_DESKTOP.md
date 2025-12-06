# Desktop Configuration

This file explains how to configure what appears on the desktop.

## Main Apps (Always Shown)

These apps are always displayed on the desktop and cannot be removed:

- **Shamlan's Computer** (`mycomputer`)
- **Shamlan's Documents** (`mydocuments`)
- **Shamlan's Socials** (`projects`)
- **E-mail Shamlan** (`contact`)
- **Shamlan's Messenger** (`about`)

## Additional Apps

You can add apps from the available apps list to the desktop by editing `desktopConfig.ts`.

### Available Apps

- **Minesweeper** (`minesweeper`)
- **Pinball** (`pinball`)
- **Paint** (`paint`)
- **Windows Media Player** (`wmp`)
- **Command Prompt** (`cmd`)

### How to Add Apps

Edit `src/config/desktopConfig.ts` and add app names to the `additionalApps` array:

```typescript
export const desktopConfig: DesktopConfig = {
  additionalApps: [
    'minesweeper',
    'pinball',
    'paint',
    // Add more app names here
  ],
  files: [],
}
```

## Desktop Files

You can add files directly to the desktop (text files, songs, videos, images).

### Adding a Text File

```typescript
{
  id: 'desktop-note-1',
  name: 'My Note.txt',
  type: 'text',
  path: '/desktop/My Note.txt',
  icon: TEXT_FILE_ICON, // Optional
  content: 'This is the text content of the file.',
}
```

### Adding a Song (Audio File)

```typescript
{
  id: 'desktop-song-1',
  name: 'My Song.mp3',
  type: 'audio',
  path: '/songs/My Song.mp3',
  icon: AUDIO_FILE_ICON, // Optional
}
```

### Adding a Video

```typescript
{
  id: 'desktop-video-1',
  name: 'My Video.mp4',
  type: 'video',
  path: '/videos/My Video.mp4',
  icon: VIDEO_FILE_ICON, // Optional
}
```

### Adding an Image

```typescript
{
  id: 'desktop-image-1',
  name: 'My Photo.jpg',
  type: 'image',
  path: '/assets/images/My Photo.jpg',
  icon: IMAGE_FILE_ICON, // Optional
  imageSrc: '/assets/images/My Photo.jpg', // Required for images
}
```

## File Paths

All file paths should be relative to the `public` directory. For example:
- `/songs/my-song.mp3` refers to `public/songs/my-song.mp3`
- `/videos/my-video.mp4` refers to `public/videos/my-video.mp4`
- `/assets/images/my-photo.jpg` refers to `public/assets/images/my-photo.jpg`

## Notes

- Each file must have a unique `id`
- The `id` is used internally and won't be visible to users
- The `name` is what users will see on the desktop
- Text files will open in Notepad when double-clicked
- Audio/video files will open in Windows Media Player
- Image files will open in the Image Viewer
- Files are displayed with appropriate icons based on their type

