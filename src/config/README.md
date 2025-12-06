# Documents Configuration

This directory contains the configuration for "Shamlan's Documents" folder structure.

## Configuration File

Edit `documentsConfig.ts` to customize what files and folders appear in "Shamlan's Documents".

## Supported File Types

- **Folders**: Can contain other folders or files
- **PDFs**: PDF documents (`.pdf`)
- **Images**: Image files (`.jpg`, `.jpeg`, `.png`, `.gif`)
- **Songs**: Audio files (`.mp3`, `.wav`, `.ogg`, `.m4a`)
- **Videos**: Video files (`.mp4`, `.avi`, `.mov`, `.wmv`)
- **Text Files**: Text documents (`.txt`)

## How to Add Files

### Adding a Folder

```typescript
{
  id: "my-folder",
  name: "My Folder",
  type: "folder",
  icon: FOLDER_ICON, // Optional: use default folder icon
}
```

Then add the folder contents in the `folders` object:

```typescript
folders: {
  "my-folder": [
    // Files and subfolders go here
  ],
}
```

### Adding a PDF

```typescript
{
  id: "my-pdf",
  name: "My Document.pdf",
  type: "file",
  icon: PDF_FILE_ICON,
  extension: "pdf",
  size: "1.2 MB",
  modified: "11/24/2025 2:00 PM",
  content: "/assets/pdfs/my-document.pdf", // Path to PDF file
}
```

### Adding an Image

```typescript
{
  id: "my-image",
  name: "My Photo.jpg",
  type: "file",
  icon: IMAGE_FILE_ICON,
  extension: "jpg",
  size: "512 KB",
  modified: "11/24/2025 2:00 PM",
  imageSrc: "/assets/images/my-photo.jpg", // Path to image file
}
```

### Adding a Song (Audio File)

```typescript
{
  id: "my-song",
  name: "My Song.mp3",
  type: "file",
  icon: AUDIO_FILE_ICON,
  extension: "mp3",
  size: "3.5 MB",
  modified: "11/24/2025 2:00 PM",
  content: "/assets/audio/my-song.mp3", // Path to audio file
}
```

### Adding a Video

```typescript
{
  id: "my-video",
  name: "My Video.mp4",
  type: "file",
  icon: VIDEO_FILE_ICON,
  extension: "mp4",
  size: "15.2 MB",
  modified: "11/24/2025 2:00 PM",
  content: "/assets/videos/my-video.mp4", // Path to video file
}
```

### Adding a Text File

```typescript
{
  id: "my-note",
  name: "My Note.txt",
  type: "file",
  icon: TEXT_FILE_ICON,
  extension: "txt",
  size: "2 KB",
  modified: "11/24/2025 2:00 PM",
  content: "This is the text content of the file.",
}
```

## File Paths

All file paths should be relative to the `public` directory. For example:
- `/assets/pdfs/my-document.pdf` refers to `public/assets/pdfs/my-document.pdf`
- `/assets/images/my-photo.jpg` refers to `public/assets/images/my-photo.jpg`

## Notes

- Each item must have a unique `id`
- The `id` is used internally and won't be visible to users
- The `name` is what users will see in the file explorer
- For folders, add their contents in the `folders` object using the folder's `id` as the key
- Audio and video files will open in Windows Media Player when double-clicked
- PDFs will open in the PDF Reader
- Images will open in the Image Viewer
- Text files will open in Notepad

