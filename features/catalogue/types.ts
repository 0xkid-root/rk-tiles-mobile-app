import type { ImageSourcePropType } from 'react-native'

export type Product = {
  id: string
  slug?: string
  name: string
  sku: string
  price: number
  hasPrice?: boolean
  size: string
  finish: string
  surface?: string
  color?: string
  stockQuantity?: number
  lowStockThreshold?: number
  categoryIds: string[]
  description: string
  image: ImageSourcePropType
  galleryImage: ImageSourcePropType
  images?: ImageSourcePropType[]
  isFeatured?: boolean
  createdAt?: string
  tag?: string
  isNew?: boolean
}

export type Category = {
  id: string
  backendId?: string
  slug?: string
  name: string
  description: string
  image: ImageSourcePropType
  productCount?: number
  displayOrder?: number
}
