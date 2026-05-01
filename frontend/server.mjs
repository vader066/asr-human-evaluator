import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import handler from './dist/server/server.js'

const app = new Hono()

// Serve everything in dist/client as static files
app.use('/*', serveStatic({ root: './dist/client' }))

// Let TanStack Start handle everything else
app.all('*', (c) => handler.fetch(c.req.raw))

serve({ fetch: app.fetch, port: Number(process.env.PORT) || 3000 })
console.log(`Server running on port ${process.env.PORT || 3000}`)
