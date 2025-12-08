import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'desktopConfig',
  title: 'Desktop Configuration',
  type: 'document',
  // Make this a singleton - only one instance allowed
  // Allow 'create' so the first document can be created
  __experimental_actions: [
    'create', // Allow creating the first instance
    'update',
    'publish',
    // Disable delete and duplicate
    // 'delete',
    // 'duplicate',
  ],
  fields: [
    defineField({
      name: 'additionalApps',
      title: 'Additional Apps',
      type: 'array',
      description: 'Apps to show on desktop (from available apps)',
      of: [
        {
          type: 'string',
          options: {
            list: [
              { title: 'Minesweeper', value: 'minesweeper' },
              { title: 'Pinball', value: 'pinball' },
              { title: 'Paint', value: 'paint' },
              { title: 'Windows Media Player', value: 'wmp' },
              { title: 'Command Prompt', value: 'cmd' },
            ],
          },
        },
      ],
    }),
    defineField({
      name: 'files',
      title: 'Desktop Files',
      type: 'array',
      description: 'Files to display on the desktop',
      of: [
        {
          type: 'reference',
          to: [{ type: 'desktopFile' }],
        },
      ],
    }),
  ],
  preview: {
    select: {},
    prepare() {
      return {
        title: 'Desktop Configuration',
        subtitle: 'Manage desktop apps and files',
      }
    },
  },
})


