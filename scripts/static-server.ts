import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, relative, resolve, sep } from 'node:path'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { root } from './content.ts'

export const output = join(root, '.output/public')

const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
}

export async function serveOutput() {
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1')
      const pathname = decodeURIComponent(url.pathname)
      const filename = resolve(
        output,
        `.${pathname}`,
        ...(pathname.endsWith('/') ? ['index.html'] : []),
      )
      const fromOutput = relative(output, filename)
      if (
        !['GET', 'HEAD'].includes(request.method ?? '') ||
        fromOutput === '..' ||
        fromOutput.startsWith(`..${sep}`)
      ) {
        response.writeHead(404).end()
        return
      }
      const file = await stat(filename)
      if (!file.isFile()) {
        response.writeHead(404).end()
        return
      }
      response.writeHead(200, {
        'Content-Type': mime[extname(filename)] ?? 'application/octet-stream',
        'Content-Length': file.size,
      })
      if (request.method === 'HEAD') response.end()
      else
        createReadStream(filename)
          .on('error', () => response.destroy())
          .pipe(response)
    } catch {
      response.writeHead(404).end()
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    async close() {
      await new Promise<void>((complete, fail) => {
        server.close((error) => (error ? fail(error) : complete()))
      })
    },
  }
}
