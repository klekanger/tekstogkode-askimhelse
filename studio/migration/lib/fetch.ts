import {createHash} from 'node:crypto'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import path from 'node:path'

/**
 * Fetches a URL with a local cache and retries.
 * The askimhelse.no WordPress server is slow and sometimes answers 503,
 * so every response is stored in `.cache/` and reused on the next run.
 */
export function createFetcher(opts: {cacheDir: string; refresh: boolean; delayMs?: number}) {
  const {cacheDir, refresh, delayMs = 800} = opts
  let lastRequest = 0

  async function politeDelay() {
    const wait = lastRequest + delayMs - Date.now()
    if (wait > 0) await new Promise((r) => setTimeout(r, wait))
    lastRequest = Date.now()
  }

  async function fetchText(url: string): Promise<string> {
    const name = createHash('sha1').update(url).digest('hex').slice(0, 16)
    const file = path.join(cacheDir, `${name}.txt`)
    if (!refresh) {
      try {
        return await readFile(file, 'utf8')
      } catch {
        // not cached yet
      }
    }

    let lastError: unknown
    for (let attempt = 1; attempt <= 5; attempt++) {
      await politeDelay()
      try {
        const res = await fetch(url, {
          headers: {'user-agent': 'askimhelse-migrering/1.0'},
          signal: AbortSignal.timeout(90_000),
        })
        if (res.status >= 500) throw new Error(`HTTP ${res.status}`)
        if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status} for ${url}`), {fatal: true})
        const text = await res.text()
        await mkdir(cacheDir, {recursive: true})
        await writeFile(file, text)
        return text
      } catch (err) {
        if ((err as {fatal?: boolean}).fatal) throw err
        lastError = err
        const backoff = 2000 * attempt
        console.warn(`  ! ${url} failed (${(err as Error).message}), retrying in ${backoff / 1000}s`)
        await new Promise((r) => setTimeout(r, backoff))
      }
    }
    throw new Error(`Gave up fetching ${url}: ${(lastError as Error)?.message}`)
  }

  return {
    text: fetchText,
    json: async <T>(url: string): Promise<T> => JSON.parse(await fetchText(url)) as T,
  }
}
