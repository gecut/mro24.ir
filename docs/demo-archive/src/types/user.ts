export interface UserProfile {
  id: string
  fullName: string
  phone: string
  email?: string
}

export interface Address {
  id: string
  title: string
  recipientName: string
  phone: string
  city: string
  postalCode: string
  fullAddress: string
  isDefault: boolean
}
