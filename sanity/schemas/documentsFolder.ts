import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'documentsFolder',
  title: "Documents Folder",
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Folder Name',
      type: 'string',
      description: 'Display name inside Shamlan\'s Documents (e.g. "Projects", "Photos 2024")',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'folderId',
      title: 'Folder ID',
      type: 'string',
      description:
        'Unique ID used internally. Lowercase, no spaces (e.g. "projects", "photos-2024"). ' +
        'Files will use this ID to target the folder.',
      validation: (Rule) =>
        Rule.required()
          .regex(/^[a-z0-9\-]+$/, {
            name: 'slug',
            invert: false,
          })
          .error('Use only lowercase letters, numbers, and dashes')
          .custom(async (value, context) => {
            if (!value) return true
            const { getClient, document } = context as any
            const client = getClient({ apiVersion: '2024-01-01' })
            const id = document?._id

            // Check if another document already uses this folderId
            const existing = await client.fetch(
              `*[_type == "documentsFolder" && folderId == $folderId && _id != $id][0]._id`,
              { folderId: value, id }
            )

            return existing ? 'Folder ID must be unique. Another folder is already using this ID.' : true
          }),
    }),
    defineField({
      name: 'parent',
      title: 'Parent Folder',
      type: 'reference',
      to: [{ type: 'documentsFolder' }],
      description:
        "Leave empty to place this folder at the root of Shamlan's Documents. " +
        'Set a parent to nest this folder inside another folder.',
      validation: (Rule) =>
        Rule.custom((value, context) => {
          if (!value) return true
          const { document } = context as any
          const currentId = document?._id
          const parentId = value?._ref

          // Prevent selecting this folder as its own parent
          if (currentId && parentId && currentId === parentId) {
            return 'A folder cannot be its own parent.'
          }

          return true
        }),
    }),
    defineField({
      name: 'icon',
      title: 'Icon Path (optional)',
      type: 'string',
      description:
        'Optional custom icon path (e.g. "./assets/gui/icons/Folder Closed.png"). ' +
        'If omitted, a default folder icon is used.',
    }),
    defineField({
      name: 'order',
      title: 'Display Order',
      type: 'number',
      description: 'Lower numbers appear first in lists',
      initialValue: 0,
    }),
  ],
  preview: {
    select: {
      title: 'name',
      subtitle: 'folderId',
    },
  },
})


