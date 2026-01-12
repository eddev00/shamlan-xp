import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'youtubeConfig',
  title: 'YouTube Configuration',
  type: 'document',
  __experimental_actions: [
    'create',
    'update',
    'publish',
  ],
  fields: [
    defineField({
      name: 'videos',
      title: 'Videos',
      type: 'array',
      description: 'List of YouTube videos to display',
      of: [
        {
          type: 'object',
          fields: [
            {
              name: 'videoId',
              title: 'Video ID',
              type: 'string',
              description: 'YouTube video ID (e.g., CSp_wRyK2ng)',
              validation: (Rule) => Rule.required(),
            },
            {
              name: 'title',
              title: 'Video Title',
              type: 'string',
              description: 'Video title (optional - will be fetched automatically if not provided)',
            },
            {
              name: 'thumbnail',
              title: 'Thumbnail URL',
              type: 'url',
              description: 'Thumbnail URL (optional - will be generated automatically if not provided)',
            },
            {
              name: 'viewCount',
              title: 'View Count',
              type: 'number',
              description: 'Number of views (optional - can be fetched automatically)',
            },
          ],
          preview: {
            select: {
              title: 'title',
              videoId: 'videoId',
            },
            prepare({ title, videoId }) {
              return {
                title: title || `Video: ${videoId}`,
                subtitle: videoId,
              }
            },
          },
        },
      ],
    }),
    defineField({
      name: 'mainVideoIndex',
      title: 'Main Video Index',
      type: 'number',
      description: 'Index of the video to display as the main video (0-based, e.g., 0 for first video)',
      validation: (Rule) => Rule.min(0).integer(),
      initialValue: 0,
    }),
  ],
  preview: {
    select: {},
    prepare() {
      return {
        title: 'YouTube Configuration',
        subtitle: 'Manage YouTube videos and main video',
      }
    },
  },
})

