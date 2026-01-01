import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { schemaTypes } from './sanity/schemas'

// Singleton document types - only one instance allowed
const singletonTypes = new Set(['desktopConfig', 'aiConfig', 'socialLinksConfig'])

// Sanity Studio automatically loads .env files
// It reads SANITY_STUDIO_PROJECT_ID and SANITY_STUDIO_DATASET by default
// Fallback to VITE_ prefixed vars for consistency, or hardcoded value
const projectId = 
  process.env.SANITY_STUDIO_PROJECT_ID || 
  process.env.VITE_SANITY_PROJECT_ID || 
  '52l97opy' // Your project ID (not sensitive, public anyway)

const dataset = 
  process.env.SANITY_STUDIO_DATASET || 
  process.env.VITE_SANITY_DATASET || 
  'production'

if (!projectId) {
  console.error('⚠️  Sanity projectId is missing!')
  console.error('Please set SANITY_STUDIO_PROJECT_ID or VITE_SANITY_PROJECT_ID in your .env file')
  console.error('Get your project ID from https://www.sanity.io/manage')
}

export default defineConfig({
  name: 'xp-replica',
  title: 'XP Replica Admin',
  
  projectId: projectId,
  dataset: dataset,
  
  basePath: '/admin',
  
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Content')
          .items([
            // Desktop Configuration as singleton (only one document)
            S.listItem()
              .title('Desktop Configuration')
              .id('desktopConfig')
              .child(
                S.document()
                  .schemaType('desktopConfig')
                  .documentId('desktopConfig')
              ),
            // AI Configuration singleton
            S.listItem()
              .title('AI Configuration')
              .id('aiConfig')
              .child(
                S.document()
                  .schemaType('aiConfig')
                  .documentId('aiConfig')
              ),
            // General Configuration singleton (background image + social links)
            S.listItem()
              .title('General Configuration')
              .id('socialLinksConfig')
              .child(
                S.document()
                  .schemaType('socialLinksConfig')
                  .documentId('socialLinksConfig')
              ),
            // Desktop Files as regular list
            S.listItem()
              .title('Files Management')
              .schemaType('desktopFile')
              .child(
                S.documentTypeList('desktopFile')
                  .title('Files Management')
              ),
            // Documents Folders management as regular list
            S.listItem()
              .title('Folders management')
              .schemaType('documentsFolder')
              .child(
                S.documentTypeList('documentsFolder')
                  .title('Folders management')
              ),
            // CMD Custom Commands as regular list
            S.listItem()
              .title('CMD Custom Commands')
              .schemaType('cmdCommand')
              .child(
                S.documentTypeList('cmdCommand')
                  .title('CMD Custom Commands')
              ),
          ]),
    }),
  ],
  
  schema: {
    types: schemaTypes,
    // Prevent creating new instances of singleton types
    templates: (templates) =>
      // Keep singleton templates removed; allow documentsFolder so "New" is available
      templates.filter((template) => !singletonTypes.has(template.schemaType)),
  },
  
  document: {
    // Restrict actions for singleton documents (disable delete, duplicate)
    // Allow create for the first instance, but structure prevents duplicates
    actions: (input, context) => {
      if (singletonTypes.has(context.schemaType)) {
        return input.filter((action) => {
          const actionName = typeof action === 'string' ? action : action?.action
          // Allow create, update, publish actions, but block delete and duplicate
          return actionName && !['delete', 'duplicate'].includes(actionName)
        })
      }
      return input
    },
  },
})

