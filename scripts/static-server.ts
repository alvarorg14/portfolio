import { createReadStream } from 'node:fs'
import { lstat, readFile, realpath } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, relative, resolve, sep } from 'node:path'
import type { AddressInfo } from 'node:net'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { createGzip } from 'node:zlib'
import { parseHeaders, stableCache } from './headers.ts'

export const output = fileURLToPath(
  new URL('../.output/public', import.meta.url),
)

const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
}

export async function serveOutput({
  directory = output,
  port = 0,
  reportOnly = false,
  provisional = false,
} = {}) {
  directory = await realpath(directory)
  const headers = provisional
    ? new Map<string, Record<string, string>>()
    : parseHeaders(await readFile(join(directory, '_headers'), 'utf8'))
  const security = { ...headers.get('/*') }
  if (reportOnly && security['Content-Security-Policy']) {
    security['Content-Security-Policy-Report-Only'] =
      security['Content-Security-Policy']
    delete security['Content-Security-Policy']
  }

  async function fileAt(path: string) {
    const name = resolve(directory, '.' + path)
    const child = relative(directory, name)
    if (child === '..' || child.startsWith('..' + sep)) return
    const metadata = await lstat(name).catch(() => undefined)
    if (!metadata?.isFile() || (await realpath(name)) !== name) return
    return { name, size: metadata.size }
  }

  const server = createServer(async (request, response) => {
    try {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.writeHead(405, { Allow: 'GET, HEAD', ...security }).end()
        return
      }
      const [raw = '', query] = (request.url ?? '').split(/\?(.*)/s)
      const pathname = decodeURIComponent(raw)
      const valid =
        raw.startsWith('/') &&
        !raw.startsWith('//') &&
        !/[\\?#]/.test(pathname) &&
        ![...pathname].some(
          (character) =>
            character.charCodeAt(0) <= 32 || character.charCodeAt(0) === 127,
        ) &&
        !pathname.split('/').some((part) => part.startsWith('.')) &&
        !['/_headers', '/_redirects', '/200.html'].includes(pathname)
      let file = valid
        ? await fileAt(
            pathname.endsWith('/') ? pathname + 'index.html' : pathname,
          )
        : undefined
      if (
        valid &&
        !pathname.endsWith('/') &&
        !file &&
        (await fileAt(pathname + '/index.html'))
      ) {
        response
          .writeHead(308, {
            ...security,
            Location:
              encodeURI(pathname) +
              '/' +
              (query === undefined ? '' : '?' + query),
          })
          .end()
        return
      }
      if (valid && file && pathname.endsWith('/index.html')) {
        response
          .writeHead(308, {
            ...security,
            Location:
              encodeURI(pathname.slice(0, -'index.html'.length)) +
              (query === undefined ? '' : '?' + query),
          })
          .end()
        return
      }
      const status = file && pathname !== '/404.html' ? 200 : 404
      const extension = extname(pathname)
      if (!file && valid && (!extension || extension === '.html'))
        file = await fileAt('/404.html')
      const servedHeaders = {
        ...security,
        ...headers.get(pathname),
        'Cache-Control':
          status === 404
            ? 'no-store'
            : (headers.get(pathname)?.['Cache-Control'] ?? stableCache),
      }
      if (!file) {
        response.writeHead(status, servedHeaders).end()
        return
      }
      const type = mime[extname(file.name)] ?? 'application/octet-stream'
      const compressible =
        /^(?:text\/|application\/(?:json|xml)|image\/svg)/.test(type)
      const gzip =
        compressible &&
        /(?:^|,)\s*gzip\s*(?=,|$|;\s*q=(?!0(?:\.0+)?(?:,|$)))/i.test(
          request.headers['accept-encoding'] ?? '',
        )
      response.writeHead(status, {
        ...servedHeaders,
        'Content-Type': type,
        ...(compressible ? { Vary: 'Accept-Encoding' } : {}),
        ...(gzip
          ? { 'Content-Encoding': 'gzip' }
          : { 'Content-Length': file.size }),
      })
      if (request.method === 'HEAD') response.end()
      else if (gzip)
        await pipeline(createReadStream(file.name), createGzip(), response)
      else await pipeline(createReadStream(file.name), response)
    } catch {
      if (response.headersSent) response.destroy()
      else
        response
          .writeHead(404, { ...security, 'Cache-Control': 'no-store' })
          .end()
    }
  })

  await new Promise<void>((complete, fail) => {
    server.once('error', fail)
    server.listen(port, '127.0.0.1', () => {
      server.off('error', fail)
      complete()
    })
  })
  return {
    origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    async close() {
      server.closeIdleConnections()
      await new Promise<void>((complete, fail) => {
        server.close((error) => (error ? fail(error) : complete()))
      })
    },
  }
}
