// Vercel entry point: the whole Express API runs as one serverless function.
// The built client is served by Vercel itself (see vercel.json).
//
// Plain JS importing the compiled server (npm run build runs first), because
// Vercel's own TypeScript step does not work with TypeScript 7.
import app from '../server/dist/app.js'
import { initDb } from '../server/dist/lib/db.js'

await initDb()

export default app
