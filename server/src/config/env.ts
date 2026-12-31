import 'dotenv/config'

const isProd = process.env.NODE_ENV === 'production'

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET
  if (secret) return secret
  if (isProd) throw new Error('JWT_SECRET must be set in production')
  console.warn('[env] JWT_SECRET is not set, using an insecure development secret')
  return 'dev-only-insecure-secret'
}

function databaseUrl(): string {
  const url = process.env.DATABASE_URL
  if (url) return url
  // Vercel has no lasting disk, so a local SQLite file can't work there.
  if (process.env.VERCEL) throw new Error('DATABASE_URL must be set on Vercel')
  return 'file:data/gym.db'
}

/** Keys that sign push notifications. Without them the app works, just without notifications. */
function vapid() {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = process.env
  if (!publicKey || !privateKey) return null
  // Push services ask for a contact: the address of the app.
  return { publicKey, privateKey, subject: process.env.VAPID_SUBJECT ?? 'https://vertea-pink.vercel.app' }
}

export const env = {
  isProd,
  port: Number(process.env.PORT ?? 4000),
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
  // file:… for a local SQLite file, or libsql://… for a hosted Turso database
  databaseUrl: databaseUrl(),
  databaseAuthToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  jwtSecret: jwtSecret(),
  vapid: vapid(),
  // Exercise GIFs/images (© Gym visual) are loaded from here at runtime.
  // Pinned to a commit: the repo replaced these files with a different library on 2026-12-31.
  exerciseMediaBaseUrl:
    process.env.EXERCISE_MEDIA_BASE_URL ??
    'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/7455efae41b330c265e7cd4b78dfa848e7ce5ebd/',
}
