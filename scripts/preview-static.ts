import { serveOutput } from './static-server.ts'

const server = await serveOutput({
  port: Number(process.env.PORT ?? 4173),
  reportOnly: process.env.PORTFOLIO_CSP_REPORT_ONLY === '1',
})
console.log(`Serving the static portfolio at ${server.origin}`)
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void server.close()
  })
}
