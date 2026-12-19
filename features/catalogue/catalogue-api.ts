import { API_BASE_URL } from '@/features/auth/auth-api'
import type { Category, Product } from '@/features/catalogue/types'
import placeholderImage from '@/public/placeholder.jpg'

export type ApiCategory = {
  _id?: string
  name: string
  slug: string
  description?: string
  image?: string
  displayOrder?: number
  isActive?: boolean
  isVisible?: boolean
  productCount?: number
}

export type ApiProduct = {
  _id?: string
  name: string
  slug: string
  SKU?: string
  category?: {
    _id?: string
    name?: string
    slug?: string
    image?: string
    isActive?: boolean
    isVisible?: boolean
  }
  description?: string
  images?: string[]
  size?: string
  finish?: string
  surface?: string
  color?: string
  price?: number
  stockQuantity?: number
  lowStockThreshold?: number
  isFeatured?: boolean
  isVisible?: boolean
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
}

type ApiEnvelope<T> = { success?: boolean; message?: string; data?: T; pagination?: { total?: number } }

export class CatalogueApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CatalogueApiError'
  }
}

async function get<T>(path: string): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'omit',
      signal: controller.signal,
    })
    const payload = await response.json().catch(() => null) as ApiEnvelope<T> | null

    if (!response.ok || payload?.success === false) {
      throw new CatalogueApiError(typeof payload?.message === 'string' ? payload.message : 'Unable to load the catalogue. Please try again.')
    }
    if (!payload || payload.data === undefined) throw new CatalogueApiError('The server returned an unreadable response.')
    return payload.data
  } catch (error) {
    if (error instanceof CatalogueApiError) throw error
    if (error instanceof Error && error.name === 'AbortError') throw new CatalogueApiError('The request timed out. Please try again.')
    throw new CatalogueApiError('Unable to reach RK Tiles. Check your connection and try again.')
  } finally {
    clearTimeout(timeout)
  }
}

function imageSource(url?: string) {
  if (typeof url !== 'string' || !url.trim()) return placeholderImage
  const imageUrl = url.trim()
  if (/^https?:\/\//i.test(imageUrl)) return { uri: imageUrl }
  const origin = API_BASE_URL.replace(/\/api\/v1\/?$/, '')
  return { uri: `${origin}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}` }
}

export function mapCategory(record: ApiCategory): Category {
  return {
    id: record._id || record.slug,
    backendId: record._id,
    slug: record.slug,
    name: record.name,
    description: record.description || '',
    image: imageSource(record.image),
    productCount: record.productCount,
    displayOrder: record.displayOrder ?? 0,
  }
}

export function mapProduct(record: ApiProduct): Product {
  const images = Array.isArray(record.images) ? record.images.filter((image): image is string => typeof image === 'string' && image.trim().length > 0) : []
  const firstImage = imageSource(images[0])
  return {
    id: record._id || record.slug,
    slug: record.slug,
    name: record.name,
    sku: record.SKU || '',
    price: typeof record.price === 'number' ? record.price : 0,
    hasPrice: typeof record.price === 'number',
    size: record.size || '',
    finish: record.finish || '',
    surface: record.surface || '',
    color: record.color || '',
    stockQuantity: typeof record.stockQuantity === 'number' ? record.stockQuantity : undefined,
    lowStockThreshold: typeof record.lowStockThreshold === 'number' ? record.lowStockThreshold : undefined,
    categoryIds: record.category?._id ? [record.category._id] : [],
    categoryName: typeof record.category?.name === 'string' ? record.category.name.trim() : '',
    description: record.description || '',
    image: firstImage,
    galleryImage: imageSource(images[1] || images[0]),
    images: images.map((image) => ({ uri: image.trim() })),
    imageUrl: images[0]?.trim() || '',
    isFeatured: Boolean(record.isFeatured),
    createdAt: record.createdAt,
    tag: record.isFeatured ? 'Featured' : undefined,
    isNew: Boolean(record.createdAt && Date.now() - new Date(record.createdAt).getTime() < 30 * 24 * 60 * 60 * 1000),
  }
}

function activeCategory(record: ApiCategory) {
  return record.isActive !== false && record.isVisible !== false && typeof record.name === 'string' && typeof record.slug === 'string'
}

function activeProduct(record: ApiProduct) {
  return record.isActive !== false && record.isVisible !== false && typeof record.name === 'string' && typeof record.slug === 'string'
}

export async function getCategories(): Promise<Category[]> {
  const data = await get<ApiCategory[]>('/categories')
  if (!Array.isArray(data)) throw new CatalogueApiError('The server returned an invalid categories list.')
  return data.filter(activeCategory).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)).map(mapCategory)
}

export async function getProducts(categoryId?: string): Promise<Product[]> {
  const path = categoryId ? `/products/category/${encodeURIComponent(categoryId)}` : '/products'
  const data = await get<ApiProduct[]>(path)
  if (!Array.isArray(data)) throw new CatalogueApiError('The server returned an invalid products list.')
  return data.filter(activeProduct).map(mapProduct)
}

export async function getProductBySlug(slug: string): Promise<Product> {
  const data = await get<ApiProduct>(`/products/slug/${encodeURIComponent(slug)}`)
  if (!data || typeof data !== 'object' || !activeProduct(data)) throw new CatalogueApiError('This product is unavailable.')
  return mapProduct(data)
}
