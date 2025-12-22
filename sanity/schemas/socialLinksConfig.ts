import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'socialLinksConfig',
  title: 'Social Links Configuration',
  type: 'document',
  // Make this a singleton - only one instance allowed
  __experimental_actions: [
    'create', // Allow creating the first instance
    'update',
    'publish',
    // Disable delete and duplicate
  ],
  fields: [
    defineField({
      name: 'youtube',
      title: 'YouTube URL',
      type: 'url',
      description: 'YouTube channel or profile URL',
      validation: (Rule) => Rule.uri({
        scheme: ['http', 'https'],
      }),
    }),
    defineField({
      name: 'instagram',
      title: 'Instagram URL',
      type: 'url',
      description: 'Instagram profile URL',
      validation: (Rule) => Rule.uri({
        scheme: ['http', 'https'],
      }),
    }),
    defineField({
      name: 'linkedin',
      title: 'LinkedIn URL',
      type: 'url',
      description: 'LinkedIn profile URL',
      validation: (Rule) => Rule.uri({
        scheme: ['http', 'https'],
      }),
    }),
  ],
  preview: {
    select: {},
    prepare() {
      return {
        title: 'Social Links Configuration',
        subtitle: 'Manage YouTube, Instagram, and LinkedIn links',
      }
    },
  },
})









