import type { Product } from '@/features/catalogue/types'

export type ListProductsRequest = {
  categoryId?: string
  search?: string
  size?: string
  finish?: string
  sort?: 'featured' | 'price-ascending' | 'price-descending' | 'newest'
}
export type ListProductsResponse = { products: Product[]; total: number }
export type GetProductRequest = { productId: string }
export type GetProductResponse = { product: Product | null }

export interface ProductService {
  list(request?: ListProductsRequest): Promise<ListProductsResponse>
  get(request: GetProductRequest): Promise<GetProductResponse>
}
