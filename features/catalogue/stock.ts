export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock' | 'unknown'

export type StockInfo = {
  status: StockStatus
  label: string
  detail: string
  quantity: number | null
  threshold: number | null
  isLowStock: boolean
  isOutOfStock: boolean
  isInStock: boolean
}

function toQuantity(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return Math.max(0, Math.floor(value))
}

function toThreshold(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return Math.max(0, Math.floor(value))
}

export function getStockInfo(stockQuantity: unknown, lowStockThreshold?: unknown): StockInfo {
  const quantity = toQuantity(stockQuantity)
  const threshold = toThreshold(lowStockThreshold)

  if (quantity === null) {
    return {
      status: 'unknown',
      label: 'Stock unavailable',
      detail: 'Available quantity unavailable',
      quantity: null,
      threshold,
      isLowStock: false,
      isOutOfStock: false,
      isInStock: false,
    }
  }

  if (quantity <= 0) {
    return {
      status: 'out_of_stock',
      label: 'Out of Stock',
      detail: 'Out of Stock - 0 available',
      quantity,
      threshold,
      isLowStock: false,
      isOutOfStock: true,
      isInStock: false,
    }
  }

  const isLow = threshold !== null ? quantity <= threshold : false
  if (isLow) {
    return {
      status: 'low_stock',
      label: 'Low Stock',
      detail: `Low Stock - Only ${quantity} ${quantity === 1 ? 'piece' : 'pieces'} left`,
      quantity,
      threshold,
      isLowStock: true,
      isOutOfStock: false,
      isInStock: false,
    }
  }

  return {
    status: 'in_stock',
    label: 'In Stock',
    detail: `In Stock - ${quantity} ${quantity === 1 ? 'piece' : 'pieces'} available`,
    quantity,
    threshold,
    isLowStock: false,
    isOutOfStock: false,
    isInStock: true,
  }
}

export function formatAvailableQuantity(quantity: number | null) {
  if (quantity === null) return 'Unavailable'
  return `${quantity} ${quantity === 1 ? 'piece' : 'pieces'}`
}
