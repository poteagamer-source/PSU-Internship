import { neon } from '@neondatabase/serverless'

const connectionString = process.env.DATABASE_URL

// Keep the SQL client server-side and fail gracefully until the local secret is configured.
export const sql = connectionString ? neon(connectionString) : null
