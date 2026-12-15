import type { Category } from '@/features/catalogue/types'

export type ListCategoriesRequest = { search?: string }
export type ListCategoriesResponse = { categories: Category[] }

export interface CategoryService {
  list(request?: ListCategoriesRequest): Promise<ListCategoriesResponse>
}
