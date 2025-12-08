# How to Use Sanity CMS - Step by Step Guide

## 🚀 Quick Start

### 1. Start the Admin Panel

Open a terminal and run:
```bash
bun run sanity
```

This will start Sanity Studio at `http://localhost:3333`

### 2. Start Your App (in another terminal)

```bash
bun run dev
```

Your app will run at `http://localhost:5173` (or similar)

---

## 📁 Adding Files to Your Desktop

### Adding a Song (Audio File)

1. **Open Sanity Studio** → Go to `http://localhost:3333`
2. **Click "Desktop File"** in the left sidebar
3. **Click "Create new"** button (top right)
4. **Fill in the form:**
   - **File Name**: `My Favorite Song.mp3`
   - **File Type**: Select `Audio File (Song)`
   - **File Upload**: Click and upload your `.mp3` file
   - **File Path**: `/songs/My Favorite Song.mp3` (this is just for display)
   - **Display Order**: `0` (lower numbers appear first)
   - **Visible on Desktop**: ✅ Check this box
5. **Click "Publish"** (top right)
6. **Refresh your app** - The song will appear on the desktop!

### Adding a Video

1. Same steps as above, but:
   - **File Type**: Select `Video File`
   - **File Upload**: Upload your `.mp4` or `.webm` file
   - **File Path**: `/videos/My Video.mp4`

### Adding an Image

1. Same steps, but:
   - **File Type**: Select `Image File`
   - **File Upload**: Upload your `.jpg`, `.png`, or `.webp` file
   - **File Path**: `/images/My Photo.jpg`
   - **Image Source Path**: (optional) Custom path for the image

### Adding a Text File

1. Same steps, but:
   - **File Type**: Select `Text File`
   - **File Upload**: Upload a `.txt` file (optional)
   - **File Path**: `/documents/My Note.txt`
   - **Text Content**: Type or paste the text content here
   - **Display Order**: Set the order

---

## 🎨 Managing Desktop Configuration

### Showing Files on Desktop

Files with "Visible on Desktop" enabled will automatically appear. But you can also control which files show up through Desktop Configuration:

1. **Go to "Desktop Configuration"** in Sanity Studio
2. **If no config exists**, click "Create new"
3. **In "Desktop Files"** section:
   - Click "Add item"
   - Select a file you created
   - Repeat for all files you want on desktop
4. **Click "Publish"**

### Adding Apps to Desktop

1. **In "Desktop Configuration"**
2. **In "Additional Apps"** section:
   - Click "Add item"
   - Select from:
     - `minesweeper` - Minesweeper game
     - `pinball` - Pinball game
     - `paint` - Paint application
     - `wmp` - Windows Media Player
     - `cmd` - Command Prompt
3. **Click "Publish"**

---

## ✏️ Editing Files

1. **Go to "Desktop File"** in Sanity Studio
2. **Click on any file** in the list
3. **Make your changes:**
   - Change the name
   - Upload a new file
   - Edit text content (for text files)
   - Change visibility
   - Change display order
4. **Click "Publish"** to save
5. **Refresh your app** to see changes

---

## 🗑️ Deleting Files

1. **Open the file** in Sanity Studio
2. **Click the "Delete" button** (usually at the bottom)
3. **Confirm deletion**
4. **Refresh your app** - The file will disappear from desktop

---

## 📋 Example Workflow

### Example: Adding Your Music Collection

1. **Create multiple audio files:**
   - Song 1: Name = "Song 1.mp3", Order = 0
   - Song 2: Name = "Song 2.mp3", Order = 1
   - Song 3: Name = "Song 3.mp3", Order = 2

2. **Make sure all have:**
   - ✅ Visible on Desktop checked
   - File uploaded
   - Published

3. **Refresh your app** - All songs appear on desktop!

4. **Double-click any song** - It opens in Windows Media Player

---

## 🎯 Tips & Tricks

### File Ordering
- Lower "Display Order" numbers appear first (left to right, top to bottom)
- Use 0, 1, 2, 3... for sequential ordering

### File Paths
- The "File Path" field is mainly for display/organization
- The actual file is stored in Sanity's CDN
- You can use paths like `/songs/...`, `/videos/...`, etc.

### Visibility
- Uncheck "Visible on Desktop" to hide a file without deleting it
- Useful for temporarily hiding files

### Text Files
- You can type content directly in "Text Content"
- Or upload a `.txt` file
- Both work - content in the field takes priority

### File Sizes
- Sanity handles large files (songs, videos) automatically
- Files are optimized and served from CDN
- No need to worry about file size limits for personal use

---

## 🔄 Seeing Changes in Your App

After publishing in Sanity:
1. **Refresh your browser** (F5 or Ctrl+R)
2. Files will automatically load from Sanity
3. New files appear on desktop
4. Deleted files disappear

---

## 🚨 Troubleshooting

### Files not appearing?
- ✅ Check "Visible on Desktop" is enabled
- ✅ Make sure file is "Published" (not just saved as draft)
- ✅ Refresh your app
- ✅ Check browser console for errors

### Can't upload files?
- ✅ Check file size (should be under a few GB)
- ✅ Check file type is supported (.mp3, .mp4, .jpg, .png, .txt, etc.)
- ✅ Try a different browser

### Changes not showing?
- ✅ Make sure you clicked "Publish" (not just "Save")
- ✅ Hard refresh browser (Ctrl+Shift+R)
- ✅ Check Sanity Studio shows the file as published

---

## 📱 Accessing Admin Panel

You have two options:

1. **Standalone**: `http://localhost:3333` (when running `bun run sanity`)
2. **Integrated**: Add `/admin` route to your app (optional, requires setup)

---

## 🎉 That's It!

You're now ready to manage all your desktop files through Sanity CMS. No more editing code - just upload, configure, and publish!

