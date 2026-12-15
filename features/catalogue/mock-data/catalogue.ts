import type { Category, Product } from '@/features/catalogue/types'
import royalIvoryImage from '@/public/tiles/royal-ivory.jpg'
import royalIvoryRoomImage from '@/public/tiles/royal-ivory-room.jpg'
import carraraImage from '@/public/tiles/carrara-white.jpg'
import carraraRoomImage from '@/public/tiles/carrara-white-room.jpg'
import oceanImage from '@/public/tiles/ocean-blue.jpg'
import oceanRoomImage from '@/public/tiles/ocean-blue-room.jpg'
import urbanImage from '@/public/tiles/urban-grey.jpg'
import urbanRoomImage from '@/public/tiles/urban-grey-room.jpg'
import oakImage from '@/public/tiles/natural-oak.jpg'
import oakRoomImage from '@/public/tiles/natural-oak-room.jpg'
import rockstoneImage from '@/public/tiles/rockstone-grey.jpg'
import rockstoneRoomImage from '@/public/tiles/rockstone-grey-room.jpg'

export const products: Product[] = [
  { id: 'royal-ivory', name: 'Royal Ivory', sku: 'RK-VT-2041', price: 78, size: '800 × 1600 mm', finish: 'Polished', categoryIds: ['floor-tiles', 'vitrified-tiles'], description: 'A calm ivory canvas with delicate natural veining. Royal Ivory brings a sense of light and quiet luxury to expansive living spaces.', image: royalIvoryImage, galleryImage: royalIvoryRoomImage, tag: 'Bestseller' },
  { id: 'carrara-white', name: 'Carrara White', sku: 'RK-WT-1820', price: 92, size: '600 × 1200 mm', finish: 'Glossy', categoryIds: ['wall-tiles', 'vitrified-tiles'], description: 'Inspired by Italian marble, fine grey veining gives Carrara White a timeless character for elegant walls and floors.', image: carraraImage, galleryImage: carraraRoomImage, isNew: true },
  { id: 'ocean-blue', name: 'Ocean Blue', sku: 'RK-WT-3108', price: 64, size: '300 × 600 mm', finish: 'Satin', categoryIds: ['wall-tiles'], description: 'A richly glazed blue surface with subtle tonal depth, designed to bring a confident accent to bathrooms and feature walls.', image: oceanImage, galleryImage: oceanRoomImage, isNew: true },
  { id: 'urban-grey', name: 'Urban Grey', sku: 'RK-VT-4210', price: 58, size: '600 × 600 mm', finish: 'Matte', categoryIds: ['floor-tiles', 'vitrified-tiles'], description: 'The honest texture of concrete, refined into a durable porcelain surface for contemporary homes and commercial spaces.', image: urbanImage, galleryImage: urbanRoomImage, tag: 'Popular' },
  { id: 'natural-oak', name: 'Natural Oak', sku: 'RK-WD-5204', price: 86, size: '200 × 1200 mm', finish: 'Wood matte', categoryIds: ['wooden-tiles'], description: 'Warm oak grain meets the everyday strength of porcelain. A natural-looking plank for inviting, low-maintenance interiors.', image: oakImage, galleryImage: oakRoomImage },
  { id: 'rockstone-grey', name: 'Rockstone Grey', sku: 'RK-OT-6102', price: 72, size: '600 × 600 mm', finish: 'Grip matte', categoryIds: ['outdoor-tiles'], description: 'A rugged stone-inspired finish with dependable grip, made for terraces, balconies and outdoor transitions.', image: rockstoneImage, galleryImage: rockstoneRoomImage, tag: 'Outdoor' },
]

export const categories: Category[] = [
  { id: 'floor-tiles', name: 'Floor Tiles', description: 'Surfaces made for the spaces you live in.', image: urbanImage },
  { id: 'wall-tiles', name: 'Wall Tiles', description: 'A refined finish for every vertical surface.', image: oceanImage },
  { id: 'vitrified-tiles', name: 'Vitrified Tiles', description: 'Beautifully strong, through and through.', image: royalIvoryImage },
  { id: 'wooden-tiles', name: 'Wooden Tiles', description: 'Natural warmth. Made for everyday living.', image: oakImage },
  { id: 'outdoor-tiles', name: 'Outdoor Tiles', description: 'Texture and traction for open-air living.', image: rockstoneImage },
]

export const getCategory = (id?: string) => categories.find((category) => category.id === id)
export const getProduct = (id?: string) => products.find((product) => product.id === id)
export const productsInCategory = (id?: string) => id ? products.filter((product) => product.categoryIds.includes(id)) : products
