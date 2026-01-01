import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'desktopFile',
  title: 'Files Management',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'File Name',
      type: 'string',
      description: 'The display name of the file (e.g., "My Song.mp3")',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'type',
      title: 'File Type',
      type: 'string',
      options: {
        list: [
          { title: 'Text File', value: 'text' },
          { title: 'Audio File (Song)', value: 'audio' },
          { title: 'Video File', value: 'video' },
          { title: 'Image File', value: 'image' },
          { title: 'PDF', value: 'pdf' },
        ],
        layout: 'radio',
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'file',
      title: 'File Upload',
      type: 'file',
      description: 'Upload the actual file (song, video, image, or text file)',
      options: {
        accept: '.mp3,.mp4,.jpg,.jpeg,.png,.gif,.webp,.txt,.pdf',
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'folder',
      title: 'Folder Location',
      type: 'string',
      description:
        'Choose which built-in location this file should appear in. ' +
        'For custom folders inside Shamlan\'s Documents, use the "Documents Folder" field below.',
      options: {
        list: [
          { title: 'My Music', value: 'music' },
          { title: 'My Videos', value: 'videos' },
          { title: 'My Pictures', value: 'pictures' },
          { title: 'My Documents (root)', value: 'mydocuments' },
          { title: 'Desktop Only', value: 'desktop' },
        ],
        layout: 'radio',
      },
      validation: (Rule) => Rule.required(),
      initialValue: 'music',
    }),
    defineField({
      name: 'documentsFolder',
      title: 'Documents Folder',
      type: 'reference',
      to: [{ type: 'documentsFolder' }],
      description:
        'Optional: pick a folder (including nested ones) inside Shamlan\'s Documents. ' +
        'If set, this overrides "My Documents (root)" etc for where the file appears in the documents tree.',
    }),
    defineField({
      name: 'path',
      title: 'File Path (Auto-generated)',
      type: 'string',
      description: 'Automatically generated based on folder selection',
      readOnly: true,
      hidden: true,
    }),
    defineField({
      name: 'content',
      title: 'Text Content',
      type: 'text',
      description: 'For text files: the content of the file',
      hidden: ({ document }) => document?.type !== 'text',
    }),
    defineField({
      name: 'icon',
      title: 'Custom Icon Path',
      type: 'string',
      description: 'Optional: Custom icon path (defaults to file type icon)',
    }),
    defineField({
      name: 'imageSrc',
      title: 'Image Source Path',
      type: 'string',
      description: 'For image files: the source path for the image',
      hidden: ({ document }) => document?.type !== 'image',
    }),
    defineField({
      name: 'coverArt',
      title: 'Cover Art Image',
      type: 'image',
      description: 'For audio files (MP3): Upload the cover art image for the song',
      options: {
        accept: '.jpg,.jpeg,.png,.webp',
      },
      hidden: ({ document }) => document?.type !== 'audio',
    }),
    defineField({
      name: 'order',
      title: 'Display Order',
      type: 'number',
      description: 'Order in which files appear on desktop (lower numbers first)',
      initialValue: 0,
    }),
    defineField({
      name: 'isVisible',
      title: 'Visible on Desktop',
      type: 'boolean',
      description: 'Whether this file should be displayed on the desktop',
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      title: 'name',
      subtitle: 'type',
      media: 'file',
    },
    prepare({ title, subtitle, media }) {
      return {
        title: title || 'Untitled File',
        subtitle: 'File',
        media: media,
      }
    },
  },
  orderings: [
    {
      title: 'Order (Low to High)',
      name: 'orderAsc',
      by: [{ field: 'order', direction: 'asc' }],
    },
    {
      title: 'Order (High to Low)',
      name: 'orderDesc',
      by: [{ field: 'order', direction: 'desc' }],
    },
    {
      title: 'Name (A-Z)',
      name: 'nameAsc',
      by: [{ field: 'name', direction: 'asc' }],
    },
  ],
})


