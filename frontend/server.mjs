import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import handler from './dist/server/server.js'

const app = new Hono()
const backendUrl = process.env.BACKEND_URL || 'http://127.0.0.1:8001'
const backendOrigin = backendUrl

app.all('/api/*', async (c) => {
	const targetUrl = new URL(c.req.url)
	const proxiedRequest = new Request(
		`${backendOrigin}${targetUrl.pathname}${targetUrl.search}`,
		c.req.raw,
	)

	return fetch(proxiedRequest)
})

// Serve everything in dist/client as static files
app.use('/*', serveStatic({ root: './dist/client' }))

// Let TanStack Start handle everything else
app.all('*', (c) => handler.fetch(c.req.raw))

serve({ fetch: app.fetch, port: Number(process.env.PORT) || 3000 })
console.log(`Server running on port ${process.env.PORT || 3000}`)
