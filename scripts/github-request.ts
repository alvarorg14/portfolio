import { setTimeout as sleep } from 'node:timers/promises'
import {
  approvedContributions,
  contributionPath,
  repositoryNames,
} from '../shared/content/github.ts'

const maxResponse = 1024 * 1024
const endpoints = new Set([
  ...repositoryNames.flatMap((name) => [
    `/repos/${name}`,
    `/repos/${name}/releases/latest`,
  ]),
  ...approvedContributions.map(contributionPath),
])

type CacheEntry = { etag: string; value: unknown }
export type GithubCache = Record<string, CacheEntry>
export interface GithubRequestOptions {
  fetch?: typeof globalThis.fetch
  token?: string
  now?: () => number
  wait?: (ms: number) => Promise<unknown>
  timeoutMs?: number
  deadlineMs?: number
  cache?: GithubCache
}

function rateDelay(headers: Headers, now: number) {
  const retryAfter = headers.get('retry-after')
  if (retryAfter !== null) {
    const delay = /^\d+$/.test(retryAfter)
      ? Number(retryAfter) * 1000
      : Date.parse(retryAfter) - now
    if (Number.isFinite(delay)) return Math.max(0, delay)
  }
  const reset = headers.get('x-ratelimit-reset')
  if (
    headers.get('x-ratelimit-remaining') === '0' &&
    reset &&
    /^\d+$/.test(reset)
  ) {
    return Math.max(0, Number(reset) * 1000 - now)
  }
}

async function body(response: Response) {
  if (
    !/^application\/(?:json|vnd\.github\+json)\b/i.test(
      response.headers.get('content-type') ?? '',
    )
  ) {
    throw new Error('unexpected content type')
  }
  const chunks: Uint8Array[] = []
  let size = 0
  if (!response.body) throw new Error('empty response')
  const reader = response.body.getReader()
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxResponse) throw new Error('response too large')
      chunks.push(value)
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown
  } finally {
    await reader.cancel().catch(() => undefined)
  }
}

export function githubClient(options: GithubRequestOptions = {}) {
  const request = options.fetch ?? globalThis.fetch
  const now = options.now ?? Date.now
  const wait = options.wait ?? sleep
  const deadline = now() + (options.deadlineMs ?? 90_000)
  const nextCache = new Map<string, CacheEntry>()

  async function get<T>(
    path: string,
    normalize: (value: unknown) => T,
    allowMissing = false,
    force = false,
  ): Promise<T | null> {
    if (!endpoints.has(path)) throw new Error('Unapproved GitHub endpoint.')
    const fail = (reason: string) => new Error(`GitHub ${path}: ${reason}.`)
    const accepted = force ? undefined : options.cache?.[path]
    const headers = new Headers({
      accept: 'application/vnd.github+json',
      'user-agent': 'alvarorg-portfolio-snapshot',
      'x-github-api-version': '2022-11-28',
    })
    if (options.token) headers.set('authorization', `Bearer ${options.token}`)
    if (accepted) headers.set('if-none-match', accepted.etag)
    let unconditional = false

    for (let attempt = 0; ; attempt++) {
      const remaining = deadline - now()
      if (remaining <= 0) throw fail('refresh deadline exceeded')
      const signal = AbortSignal.timeout(
        Math.min(options.timeoutMs ?? 10_000, remaining),
      )
      let response: Response | undefined
      try {
        response = await request(`https://api.github.com${path}`, {
          headers,
          signal,
          redirect: 'manual',
        })
      } catch {
        if (attempt >= 2) throw fail('network failure or timeout')
      }
      if (response?.status === 304) {
        if (accepted && !unconditional) {
          nextCache.set(path, accepted)
          return accepted.value as T
        }
        if (unconditional) throw fail('304 without matching cached data')
        unconditional = true
        headers.delete('if-none-match')
        attempt--
        continue
      }
      if (response?.status === 200) {
        let value: T
        try {
          value = normalize(await body(response))
        } catch {
          if (signal.aborted && attempt < 2) continue
          throw fail('invalid response data or identity')
        }
        const etag = response.headers.get('etag')
        if (etag && /^(?:W\/)?"[\x21\x23-\x7e]{1,120}"$/.test(etag))
          nextCache.set(path, { etag, value })
        return value
      }
      await response?.body?.cancel()
      if (response?.status === 404 && allowMissing) {
        nextCache.delete(path)
        return null
      }
      const rate = response && rateDelay(response.headers, now())
      const status = response?.status
      if (
        response &&
        (attempt >= 2 ||
          !(
            status! >= 500 ||
            status === 429 ||
            (status === 403 && rate !== undefined)
          ))
      ) {
        throw fail(`HTTP ${status}`)
      }
      const delay = rate ?? 250 * 2 ** attempt
      if (now() + delay >= deadline)
        throw fail('retry would exceed refresh deadline')
      await wait(delay)
    }
  }
  return { get, nextCache }
}
