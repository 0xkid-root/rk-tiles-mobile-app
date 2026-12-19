import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchCatalogueResource, getCachedCatalogue, isCatalogueStale, CATALOGUE_STALE_TIME_MS } from '@/features/catalogue/catalogue-cache'
import { getCategories, getProductBySlug, getProducts } from '@/features/catalogue/catalogue-api'
import type { Category, Product } from '@/features/catalogue/types'

type ResourceState<T> = {
  data: T
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  retry: () => void
  refresh: (options?: { force?: boolean }) => Promise<void>
}

function useResource<T>(load: () => Promise<T>, initialData: T, key: string): ResourceState<T> {
  const cached = getCachedCatalogue<T>(key)
  const [data, setData] = useState<T>(cached?.data ?? initialData)
  const [isLoading, setIsLoading] = useState(!cached)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const mountedRef = useRef(true)
  const dataRef = useRef<T>(cached?.data ?? initialData)
  const keyRef = useRef(key)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  // Sync state when key changes (category filter / slug). Reuse cache when present.
  useEffect(() => {
    keyRef.current = key
    const nextCached = getCachedCatalogue<T>(key)
    const nextData = nextCached?.data ?? initialData
    dataRef.current = nextData
    setData(nextData)
    setError(null)
    setIsRefreshing(false)
    setIsLoading(!nextCached)
  }, [key, initialData])

  useEffect(() => {
    dataRef.current = data
  }, [data])

  const refresh = useCallback(async (options?: { force?: boolean }) => {
    const force = options?.force !== false // explicit refresh() defaults to forced network fetch
    const activeKey = key
    const hasData = dataRef.current !== initialData

    // Avoid unnecessary fetches: when not forced and cache exists/fresh, reuse it.
    if (!force) {
      const freshCached = getCachedCatalogue<T>(activeKey)
      if (freshCached && !isCatalogueStale(activeKey, CATALOGUE_STALE_TIME_MS)) {
        if (mountedRef.current && keyRef.current === activeKey) {
          dataRef.current = freshCached.data
          setData(freshCached.data)
          setError(null)
          setIsLoading(false)
          setIsRefreshing(false)
        }
        return
      }
    }

    if (mountedRef.current && keyRef.current === activeKey) {
      if (hasData) setIsRefreshing(true)
      else setIsLoading(true)
      if (!hasData) setError(null)
    }

    try {
      const result = await fetchCatalogueResource(activeKey, load, { force, staleTimeMs: CATALOGUE_STALE_TIME_MS })
      if (!mountedRef.current || keyRef.current !== activeKey) return
      dataRef.current = result
      setData(result)
      setError(null)
    } catch (reason: unknown) {
      if (!mountedRef.current || keyRef.current !== activeKey) return
      const existing = getCachedCatalogue<T>(activeKey)
      if (existing) {
        dataRef.current = existing.data
        setData(existing.data)
      } else if (dataRef.current === initialData) {
        setData(initialData)
      }
      // Keep existing cached data visible; surface error.
      setError(reason instanceof Error ? reason.message : 'Unable to load catalogue data.')
    } finally {
      if (mountedRef.current && keyRef.current === activeKey) {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
  }, [initialData, key, load])

  // Initial load only when there is no cached data. No refetch on remount/navigation/focus/app foreground.
  useEffect(() => {
    const cachedNow = getCachedCatalogue<T>(key)
    if (cachedNow) {
      dataRef.current = cachedNow.data
      setData(cachedNow.data)
      setIsLoading(false)
      return
    }
    void refresh({ force: false })
  }, [key, refresh])

  const retry = useCallback(() => { void refresh({ force: true }) }, [refresh])

  return { data, isLoading, isRefreshing, error, retry, refresh }
}

export function useCategories() {
  return useResource<Category[]>(getCategories, EMPTY_CATEGORIES, 'categories')
}

export function useProducts(categoryId?: string) {
  const load = useCallback(() => getProducts(categoryId), [categoryId])
  return useResource<Product[]>(load, EMPTY_PRODUCTS, `products:${categoryId ?? 'all'}`)
}

export function useProduct(slug?: string) {
  const load = useCallback(async () => {
    if (!slug) throw new Error('Product not found.')
    return getProductBySlug(slug)
  }, [slug])
  return useResource<Product | null>(load, null, `product:${slug ?? ''}`)
}

const EMPTY_CATEGORIES: Category[] = []
const EMPTY_PRODUCTS: Product[] = []
