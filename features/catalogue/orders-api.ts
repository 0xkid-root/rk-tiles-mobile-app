import { API_BASE_URL } from '@/features/auth/auth-api'

export type OrderStatus = 'CONFIRMED' | 'PROCESSING' | 'DISPATCHED' | 'COMPLETED' | 'CANCELLED'

export type OrderDealer = {
  _id?: string
  dealerId?: string
  businessName?: string
  ownerName?: string
  email?: string
  mobile?: string
}

export type OrderProduct = {
  _id?: string
  name?: string
  SKU?: string
  sku?: string
  slug?: string
  images?: string[]
  price?: number
  stockQuantity?: number
  category?: unknown
}

export type OrderItem = {
  _id?: string
  product?: OrderProduct | string | null
  productName: string
  sku?: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export type Order = {
  _id: string
  orderNumber: string
  dealer?: OrderDealer | string
  items: OrderItem[]
  totalQuantity: number
  totalAmount: number
  status: OrderStatus
  orderDate?: string
  createdAt?: string
  updatedAt?: string
  cancellationReason?: string
  cancelledBy?: string | OrderDealer
  cancelledByRole?: 'admin' | 'dealer'
  cancelledAt?: string
  inventoryRestoredAt?: string
}

export type OrdersPagination = {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type InsufficientStockItem = {
  productId?: string
  productName: string
  requestedQuantity: number
  availableQuantity: number
}

type ApiEnvelope<T> = { success?: boolean; message?: string; data?: T; pagination?: OrdersPagination; errors?: unknown }

export class OrderApiError extends Error {
  status: number
  data: unknown

  constructor(message: string, status: number, data?: unknown) {
    super(message)
    this.name = 'OrderApiError'
    this.status = status
    this.data = data
  }
}

async function request<T>(path: string, token: string, options: { method: 'GET' | 'POST' | 'PATCH'; body?: unknown }): Promise<{ data: T; pagination?: OrdersPagination; message: string }> {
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
      throw new OrderApiError(
        typeof payload?.message === 'string' && payload.message.trim() ? payload.message : fallback(response.status),
        response.status,
        payload?.data,
      )
    }
    if (!payload || payload.data === undefined) {
      throw new OrderApiError('The server returned an unreadable response.', response.status)
    }
    return { data: payload.data, pagination: payload.pagination, message: payload.message ?? '' }
  } catch (error) {
    if (error instanceof OrderApiError) throw error
    if (error instanceof Error && error.name === 'AbortError') throw new OrderApiError('The request timed out. Please try again.', 0)
    throw new OrderApiError('Unable to reach RK Tiles. Check your connection and try again.', 0)
  } finally {
    clearTimeout(timeout)
  }
}

function fallback(status: number) {
  if (status === 400) return 'The request could not be completed. Please check your cart and try again.'
  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 403) return 'Your dealer account is not authorized for this action.'
  if (status === 404) return 'The requested order was not found.'
  if (status === 409) return 'This action could not be completed because the order or stock state changed.'
  if (status >= 500) return 'RK Tiles is temporarily unavailable. Please try again later.'
  return 'Unable to complete the request. Please try again.'
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null
}

function asString(value: unknown) {
  return typeof value === 'string' ? value : ''
}

function asNumber(value: unknown, fallbackValue = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallbackValue
}

function normalizeOrderItem(value: unknown): OrderItem {
  const item = asRecord(value) ?? {}
  const productRaw = item.product
  const product = typeof productRaw === 'string'
    ? productRaw
    : productRaw && typeof productRaw === 'object'
      ? (productRaw as OrderProduct)
      : null
  return {
    _id: asString(item._id) || undefined,
    product,
    productName: asString(item.productName) || (product && typeof product === 'object' ? asString((product as OrderProduct).name) : '') || 'Product',
    sku: asString(item.sku) || (product && typeof product === 'object' ? (asString((product as OrderProduct).SKU) || asString((product as OrderProduct).sku)) : '') || '',
    quantity: Math.max(0, Math.floor(asNumber(item.quantity, 0))),
    unitPrice: asNumber(item.unitPrice, 0),
    lineTotal: asNumber(item.lineTotal, 0),
  }
}

export function normalizeOrder(value: unknown): Order {
  const order = asRecord(value) ?? {}
  const itemsRaw = Array.isArray(order.items) ? order.items : []
  return {
    _id: asString(order._id),
    orderNumber: asString(order.orderNumber),
    dealer: (order.dealer && typeof order.dealer === 'object') ? (order.dealer as OrderDealer) : asString(order.dealer) || undefined,
    items: itemsRaw.map(normalizeOrderItem),
    totalQuantity: Math.max(0, Math.floor(asNumber(order.totalQuantity, 0))),
    totalAmount: asNumber(order.totalAmount, 0),
    status: (asString(order.status) as OrderStatus) || 'CONFIRMED',
    orderDate: asString(order.orderDate) || undefined,
    createdAt: asString(order.createdAt) || undefined,
    updatedAt: asString(order.updatedAt) || undefined,
    cancellationReason: asString(order.cancellationReason) || undefined,
    cancelledBy: (order.cancelledBy && typeof order.cancelledBy === 'object') ? (order.cancelledBy as OrderDealer) : asString(order.cancelledBy) || undefined,
    cancelledByRole: order.cancelledByRole === 'admin' || order.cancelledByRole === 'dealer' ? order.cancelledByRole : undefined,
    cancelledAt: asString(order.cancelledAt) || undefined,
    inventoryRestoredAt: asString(order.inventoryRestoredAt) || undefined,
  }
}

export function normalizeOrdersPagination(value: unknown, fallbackPage: number, fallbackLimit: number): OrdersPagination {
  const p = asRecord(value) ?? {}
  const page = Math.max(1, Math.floor(asNumber(p.page, fallbackPage)))
  const limit = Math.max(1, Math.floor(asNumber(p.limit, fallbackLimit)))
  const total = Math.max(0, Math.floor(asNumber(p.total, 0)))
  const totalPages = Math.max(1, Math.floor(asNumber(p.totalPages, 1)))
  return { page, limit, total, totalPages }
}

export function getInsufficientStockItems(data: unknown): InsufficientStockItem[] {
  const root = asRecord(data)
  const items = Array.isArray(root?.items) ? root.items : []
  return items.map((value) => {
    const item = asRecord(value) ?? {}
    return {
      productId: asString(item.productId) || undefined,
      productName: asString(item.productName) || 'Product',
      requestedQuantity: Math.max(0, Math.floor(asNumber(item.requestedQuantity, 0))),
      availableQuantity: Math.max(0, Math.floor(asNumber(item.availableQuantity, 0))),
    }
  })
}

export async function placeOrder(token: string) {
  const result = await request<unknown>('/dealer/orders', token, { method: 'POST' })
  return normalizeOrder(result.data)
}

export async function getMyOrders(token: string, params?: { page?: number; limit?: number; status?: OrderStatus }) {
  const page = params?.page && params.page > 0 ? Math.floor(params.page) : 1
  const limit = params?.limit && params.limit > 0 ? Math.floor(params.limit) : 10
  const query = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (params?.status) query.set('status', params.status)
  const result = await request<unknown>(`/dealer/orders?${query.toString()}`, token, { method: 'GET' })
  const list = Array.isArray(result.data) ? result.data.map(normalizeOrder) : []
  return {
    orders: list,
    pagination: normalizeOrdersPagination(result.pagination, page, limit),
  }
}

export async function getOrderById(token: string, orderId: string) {
  const result = await request<unknown>(`/dealer/orders/${encodeURIComponent(orderId)}`, token, { method: 'GET' })
  return normalizeOrder(result.data)
}

export async function cancelOrder(token: string, orderId: string, reason?: string) {
  const trimmed = reason?.trim()
  const body = trimmed ? { reason: trimmed } : undefined
  const result = await request<unknown>(`/dealer/orders/${encodeURIComponent(orderId)}/cancel`, token, { method: 'PATCH', body })
  return normalizeOrder(result.data)
}

export function formatOrderDate(value?: string) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return date.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function formatMoney(amount: number) {
  const safe = Number.isFinite(amount) ? amount : 0
  return `Rs. ${safe.toFixed(2)}`
}

export function statusLabel(status: OrderStatus) {
  switch (status) {
    case 'CONFIRMED': return 'Confirmed'
    case 'PROCESSING': return 'Processing'
    case 'DISPATCHED': return 'Dispatched'
    case 'COMPLETED': return 'Completed'
    case 'CANCELLED': return 'Cancelled'
    default: return status
  }
}
