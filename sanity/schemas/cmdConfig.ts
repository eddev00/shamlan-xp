import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'cmdCommand',
  title: 'CMD Custom Command',
  type: 'document',
  fields: [
    defineField({
      name: 'command',
      title: 'Command Name',
      type: 'string',
      description: 'The command name (e.g., "hello", "about", "info")',
      validation: (Rule) => 
        Rule.required()
          .min(1)
          .max(50)
          .regex(/^[a-zA-Z0-9_-]+$/, {
            name: 'alphanumeric',
            invert: false,
          })
          .error('Command name must be alphanumeric and can contain underscores or hyphens'),
    }),
    defineField({
      name: 'response',
      title: 'Command Response',
      type: 'text',
      description: 'The text output when this command is executed',
      rows: 5,
      validation: (Rule) => Rule.required().min(1),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'string',
      description: 'Optional description shown in the help command',
      validation: (Rule) => Rule.max(200),
    }),
    defineField({
      name: 'isActive',
      title: 'Active',
      type: 'boolean',
      description: 'Whether this command is currently active',
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      command: 'command',
      description: 'description',
      isActive: 'isActive',
    },
    prepare({ command, description, isActive }) {
      return {
        title: command || 'Unnamed Command',
        subtitle: description || (isActive ? 'Active' : 'Inactive'),
      }
    },
  },
  orderings: [
    {
      title: 'Command Name',
      name: 'commandAsc',
      by: [{ field: 'command', direction: 'asc' }],
    },
  ],
})





















