import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** In `npm run dev`, serve /api/simplify with the same code Netlify runs in production. */
function apiInDev(): Plugin {
  return {
    name: 'api-in-dev',
    configureServer(server) {
      server.middlewares.use('/api/simplify', async (req, res) => {
        const { default: handler } = await server.ssrLoadModule('/netlify/edge-functions/simplify.ts')
        const body: Buffer[] = []
        for await (const chunk of req) body.push(chunk)
        const response: Response = await handler(
          new Request('http://localhost/api/simplify', {
            method: req.method,
            body: req.method === 'POST' ? Buffer.concat(body) : undefined,
          }),
        )
        res.statusCode = response.status
        res.setHeader('Content-Type', response.headers.get('Content-Type') ?? 'application/json')
        for await (const piece of response.body ?? []) res.write(piece)
        res.end()
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), apiInDev()],
})
