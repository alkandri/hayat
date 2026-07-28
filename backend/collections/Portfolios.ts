import type { CollectionConfig } from 'payload'

export const Portfolios: CollectionConfig = {
  slug: 'portfolios',
  access: {
    read: ({ req: { user } }: any) => {
      if (!user) return false
      return { user: { equals: user.id } }
    },
    update: ({ req: { user } }: any) => {
      if (!user) return false
      return { user: { equals: user.id } }
    },
    delete: ({ req: { user } }: any) => {
      if (!user) return false
      return { user: { equals: user.id } }
    },
    create: ({ req: { user } }: any) => !!user,
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      hasMany: false,
    },
    {
      name: 'portfolioData',
      type: 'json',
      required: true,
      label: 'Portfolio JSON Data (Legacy Sync)',
    },
  ],
}
