import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import handler from './dist/server/server.js'

const app = new Hono()

app.use('/assets/*', serveStatic({ root: './dist/client' }))
app.use('/favicon.ico', serveStatic({ root: './dist/client' }))
app.use('/voice-data/*', serveStatic({ root: './dist/client' }))
app.all('*', (c) => handler.fetch(c.req.raw))

serve({ fetch: app.fetch, port: Number(process.env.PORT) || 3000 })
console.log(`Server running on port ${process.env.PORT || 3000}`)
