import type { ImageSourcePropType } from 'react-native'

export type TransportCategoryId = 'auto-rickshaw' | 'e-rickshaw' | 'tempo' | 'cargo' | 'truck'

export type TransportCategory = {
  id: TransportCategoryId
  title: string
  description: string
  accent: string
  image: ImageSourcePropType
}

export type Transporter = {
  id: string
  categoryId: TransportCategoryId
  vehicleType: string
  vehicleName: string
  registrationNumber: string
  driverName: string
  contactNumber: string
  address: string
  availability: string
  details: string
  image: ImageSourcePropType
}
