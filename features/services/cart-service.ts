import type { Cart } from '@/features/catalogue/cart-api'

export type CartSnapshot = Cart
export type UpdateCartLineRequest = { productId: string; quantity: number }

export interface CartService {
  get(): Promise<CartSnapshot>
  add(productId: string, quantity?: number): Promise<CartSnapshot>
  update(request: UpdateCartLineRequest): Promise<CartSnapshot>
  remove(productId: string): Promise<CartSnapshot>
  clear(): Promise<CartSnapshot>
}
