import { API_BASE_URL } from '@/features/auth/auth-api'

export type CartProduct = {
  _id?: string
  name: string
  slug?: string
  SKU?: string
  images?: string[]
  size?: string
  finish?: string
  surface?: string
  color?: string
  price?: number
  stockQuantity?: number
  lowStockThreshold?: number
  isActive?: boolean
  isVisible?: boolean
  category?: { _id?: string; name?: string; slug?: string; isActive?: boolean; isVisible?: boolean }
}

export type CartItem = {
  product: CartProduct | string | null
  quantity: number
  addedAt?: string
  updatedAt?: string
}

export type Cart = {
  _id?: string
  dealer?: string
  items: CartItem[]
  totalUniqueProducts: number
  totalQuantity: number
  distinctCategoriesCount: number
  createdAt?: string
  updatedAt?: string
}

type ApiEnvelope<T> = { success?: boolean; message?: string; data?: T }

export class CartApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'CartApiError'
    this.status = status
  }
}

async function request<T>(path: string, token: string, options: { method: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown }): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      credentials: 'omit',
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
      signal: controller.signal,
    })
    const payload = await response.json().catch(() => null) as ApiEnvelope<T> | null
    if (!response.ok || payload?.success === false) {
      throw new CartApiError(typeof payload?.message === 'string' ? payload.message : fallback(response.status), response.status)
    }
    if (!payload || payload.data === undefined) throw new CartApiError('The server returned an unreadable response.', response.status)
    return payload.data
  } catch (error) {
    if (error instanceof CartApiError) throw error
    if (error instanceof Error && error.name === 'AbortError') throw new CartApiError('The request timed out. Please try again.', 0)
    throw new CartApiError('Unable to reach RK Tiles. Check your connection and try again.', 0)
  } finally {
    clearTimeout(timeout)
  }
}

function fallback(status: number) {
  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 403) return 'Your dealer account is not approved or active yet.'
  if (status === 404) return 'Cart item was not found.'
  if (status >= 500) return 'RK Tiles is temporarily unavailable. Please try again later.'
  return 'Unable to update your cart. Please try again.'
}

function normalizeCart(data: Cart): Cart {
  return {
    _id: data?._id,
    dealer: data?.dealer,
    items: Array.isArray(data?.items) ? data.items : [],
    totalUniqueProducts: typeof data?.totalUniqueProducts === 'number' ? data.totalUniqueProducts : 0,
    totalQuantity: typeof data?.totalQuantity === 'number' ? data.totalQuantity : 0,
    distinctCategoriesCount: typeof data?.distinctCategoriesCount === 'number' ? data.distinctCategoriesCount : 0,
    createdAt: data?.createdAt,
    updatedAt: data?.updatedAt,
  }
}

export async function getCart(token: string) {
  return normalizeCart(await request<Cart>('/dealer/cart', token, { method: 'GET' }))
}

export async function addCartItem(token: string, productId: string, quantity = 1) {
  return normalizeCart(await request<Cart>('/dealer/cart/items', token, { method: 'POST', body: { productId, quantity } }))
}

export async function updateCartItem(token: string, productId: string, quantity: number) {
  return normalizeCart(await request<Cart>(`/dealer/cart/items/${encodeURIComponent(productId)}`, token, { method: 'PATCH', body: { quantity } }))
}

export async function removeCartItem(token: string, productId: string) {
  return normalizeCart(await request<Cart>(`/dealer/cart/items/${encodeURIComponent(productId)}`, token, { method: 'DELETE' }))
}

export async function clearCart(token: string) {
  return normalizeCart(await request<Cart>('/dealer/cart', token, { method: 'DELETE' }))
}

export function getCartProductId(item: CartItem) {
  if (!item.product || typeof item.product === 'string') return typeof item.product === 'string' ? item.product : null
  return item.product._id ?? null
}

