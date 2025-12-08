import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'aiConfig',
  title: 'AI Configuration',
  type: 'document',
  __experimental_actions: ['create', 'update', 'publish'],
  fields: [
    defineField({
      name: 'systemPrompt',
      title: 'System Prompt',
      type: 'text',
      rows: 5,
      description: 'Sets the AI persona and behavior shown in MSN.',
      validation: (Rule) => Rule.required().min(10),
    }),
    defineField({
      name: 'knowledgeBase',
      title: 'Knowledge Base',
      type: 'text',
      rows: 8,
      description: 'Facts about Shamlan to include with every request.',
      validation: (Rule) => Rule.required().min(10),
    }),
  ],
  preview: {
    select: {
      title: 'systemPrompt',
    },
    prepare({ title }) {
      return {
        title: 'AI Configuration',
        subtitle: title ? title.slice(0, 60) : 'Configure system prompt & knowledge',
      }
    },
  },
})

