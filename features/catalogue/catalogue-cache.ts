export const CATALOGUE_STALE_TIME_MS = Number.POSITIVE_INFINITY
export const CATALOGUE_GC_TIME_MS = Number.POSITIVE_INFINITY

type CacheEntry<T> = {
  data: T
  fetchedAt: number
}

const cache = new Map<string, CacheEntry<unknown>>()
const inflight = new Map<string, Promise<unknown>>()

export function getCachedCatalogue<T>(key: string): CacheEntry<T> | null {
  const entry = cache.get(key)
  return (entry as CacheEntry<T> | undefined) ?? null
}

export function isCatalogueStale(key: string, staleTimeMs = CATALOGUE_STALE_TIME_MS) {
  const entry = cache.get(key)
  if (!entry) return true
  if (!Number.isFinite(staleTimeMs)) return false
  return Date.now() - entry.fetchedAt > staleTimeMs
}

export function setCachedCatalogue<T>(key: string, data: T) {
  cache.set(key, { data, fetchedAt: Date.now() })
}

export async function fetchCatalogueResource<T>(
  key: string,
  loader: () => Promise<T>,
  options?: { force?: boolean; staleTimeMs?: number },
): Promise<T> {
  const force = options?.force === true
  const staleTimeMs = options?.staleTimeMs ?? CATALOGUE_STALE_TIME_MS
  const existing = getCachedCatalogue<T>(key)

  if (!force && existing && !isCatalogueStale(key, staleTimeMs)) {
    return existing.data
  }

  const pending = inflight.get(key) as Promise<T> | undefined
  if (pending) return pending

  const request = loader()
    .then((data) => {
      setCachedCatalogue(key, data)
      return data
    })
    .finally(() => {
      if (inflight.get(key) === request) inflight.delete(key)
    })

  inflight.set(key, request as Promise<unknown>)
  return request
}
