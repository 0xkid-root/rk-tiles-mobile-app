'use client'

import { useCallback, useEffect, useState } from 'react'
import { getCategories, getProductBySlug, getProducts } from '@/features/catalogue/catalogue-api'
import type { Category, Product } from '@/features/catalogue/types'

type ResourceState<T> = {
  data: T
  isLoading: boolean
  error: string | null
  retry: () => void
}

function useResource<T>(load: () => Promise<T>, initialData: T, key: string): ResourceState<T> {
  const [data, setData] = useState(initialData)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  const retry = useCallback(() => setAttempt((current) => current + 1), [])

  useEffect(() => {
    let current = true
    setIsLoading(true)
    setError(null)
    load().then((result) => {
      if (current) setData(result)
    }).catch((reason: unknown) => {
      if (current) {
        setData(initialData)
        setError(reason instanceof Error ? reason.message : 'Unable to load catalogue data.')
      }
    }).finally(() => {
      if (current) setIsLoading(false)
    })
    return () => { current = false }
  }, [attempt, initialData, key, load])

  return { data, isLoading, error, retry }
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
