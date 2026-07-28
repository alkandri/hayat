import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    useAPIKey: true,
    maxLoginAttempts: 5,
    lockTime: 600000, // 10 minutes
  },
  admin: {
    useAsTitle: 'email',
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'theme',
      type: 'select',
      options: ['light', 'dark'],
      defaultValue: 'dark',
    },
    {
      name: 'language',
      type: 'select',
      options: ['en', 'ar'],
      defaultValue: 'ar',
    },
    // The "pin" will be replaced by the standard Payload password field from auth,
    // which automatically hashes passwords with bcrypt/argon2.
  ],
}
