# Sanity CMS Setup Guide

This project uses Sanity CMS to manage desktop files (songs, videos, images, text files) and desktop configuration.

## Initial Setup

1. **Create a Sanity account and project**
   - Go to https://www.sanity.io/
   - Sign up or log in
   - Create a new project
   - Note your Project ID and Dataset name (usually "production")

2. **Configure environment variables**
   - Copy `.env.example` to `.env`
   - Add your Sanity credentials:
     ```
     VITE_SANITY_PROJECT_ID=your-project-id
     VITE_SANITY_DATASET=production
     ```

3. **Initialize Sanity Studio** (if not already done)
   ```bash
   bun run sanity init
   ```
   - Choose "Create new project" or "Use existing project"
   - Select your project
   - Choose dataset (usually "production")
   - Accept the default configuration

4. **Start Sanity Studio**
   ```bash
   bun run sanity
   ```
   - This will start the admin panel at `http://localhost:3333`
   - You can also access it at `/admin` when running the main app

## Using the Admin Panel

### Managing Desktop Files

1. **Create a new file:**
   - Go to "Desktop File" in the sidebar
   - Click "Create new"
   - Fill in:
     - **File Name**: Display name (e.g., "My Song.mp3")
     - **File Type**: Select from Text, Audio, Video, or Image
     - **File Upload**: Upload the actual file
     - **File Path**: Path where file should be accessible (e.g., "/songs/My Song.mp3")
     - **Text Content**: For text files only
     - **Image Source Path**: For image files only
     - **Display Order**: Order in which files appear (lower numbers first)
     - **Visible on Desktop**: Toggle to show/hide on desktop

2. **Edit a file:**
   - Click on any file in the list
   - Make your changes
   - Click "Publish" to save

3. **Delete a file:**
   - Open the file
   - Click the "Delete" button
   - Confirm deletion

### Managing Desktop Configuration

1. **Configure desktop apps:**
   - Go to "Desktop Configuration"
   - If no config exists, create one
   - Add apps to "Additional Apps" array:
     - minesweeper
     - pinball
     - paint
     - wmp (Windows Media Player)
     - cmd (Command Prompt)

2. **Link files to desktop:**
   - In "Desktop Configuration"
   - Add files to "Desktop Files" array
   - Files must be created first in "Desktop File"

## File Types Supported

- **Text Files**: `.txt` files with editable content
- **Audio Files**: `.mp3`, `.wav`, etc. (songs)
- **Video Files**: `.mp4`, `.webm`, etc.
- **Image Files**: `.jpg`, `.png`, `.webp`, etc.

## Deployment

### Deploy Sanity Studio

```bash
bun run sanity:deploy
```

This will deploy your admin panel to `https://your-project.sanity.studio`

### Build for Production

```bash
bun run sanity:build
```

## Troubleshooting

### Files not appearing on desktop
- Check that files have "Visible on Desktop" enabled
- Verify files are linked in "Desktop Configuration"
- Check browser console for errors
- Ensure environment variables are set correctly

### Can't access admin panel
- Make sure Sanity Studio is running: `bun run sanity`
- Check that environment variables are set
- Verify your Project ID and Dataset are correct

### Files not loading
- Check that files are published in Sanity
- Verify file URLs are accessible
- Check browser console for CORS or network errors

## API Usage

The app automatically fetches files from Sanity on startup. Files are cached and updated when the config changes.

To manually refresh:
- The desktop will automatically refresh when Sanity data changes
- Or restart the app


