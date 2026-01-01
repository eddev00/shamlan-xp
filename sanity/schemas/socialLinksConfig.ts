import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'socialLinksConfig',
  title: 'General Configuration',
  type: 'document',
  // Make this a singleton - only one instance allowed
  __experimental_actions: [
    'create', // Allow creating the first instance
    'update',
    'publish',
    // Disable delete and duplicate
  ],
  fieldsets: [
    {
      name: 'background',
      title: 'Background Image',
      options: { collapsible: true, collapsed: false },
    },
    {
      name: 'social',
      title: 'Social Links',
      options: { collapsible: true, collapsed: false },
    },
    {
      name: 'contact',
      title: 'Contact Form',
      options: { collapsible: true, collapsed: false },
    },
  ],
  fields: [
    // Background section
    defineField({
      name: 'backgroundImage',
      title: 'Desktop Background Image',
      type: 'image',
      description: 'Image to use as the desktop background (e.g. Windows XP Bliss).',
      options: {
        hotspot: true,
      },
      fieldset: 'background',
    }),

    // Social links section
    defineField({
      name: 'youtube',
      title: 'YouTube URL',
      type: 'url',
      description: 'YouTube channel or profile URL',
      validation: (Rule) =>
        Rule.uri({
          scheme: ['http', 'https'],
        }),
      fieldset: 'social',
    }),
    defineField({
      name: 'instagram',
      title: 'Instagram URL',
      type: 'url',
      description: 'Instagram profile URL',
      validation: (Rule) =>
        Rule.uri({
          scheme: ['http', 'https'],
        }),
      fieldset: 'social',
    }),
    defineField({
      name: 'linkedin',
      title: 'LinkedIn URL',
      type: 'url',
      description: 'LinkedIn profile URL',
      validation: (Rule) =>
        Rule.uri({
          scheme: ['http', 'https'],
        }),
      fieldset: 'social',
    }),

    // Contact form section
    defineField({
      name: 'contactEmail',
      title: 'Contact Email',
      type: 'email',
      description: 'Email address where contact form submissions will be sent',
      validation: (Rule) => Rule.email().required(),
      fieldset: 'contact',
    }),
  ],
  preview: {
    select: {},
    prepare() {
      return {
        title: 'General Configuration',
        subtitle: 'Background image, social links, and contact settings',
      }
    },
  },
})
















