export type DealerAddress = { street?: string; city?: string; state?: string; pincode?: string; country?: string }
export type RegistrationStatus = 'pending' | 'approved' | 'rejected'

export type Dealer = {
  role?: string
  approvalStatus?: RegistrationStatus
  accountStatus?: string
  isActive?: boolean
  ownerName?: string
  businessName?: string
  email?: string
  mobile?: string
  alternateMobile?: string
  dealerId?: string
  gstNumber?: string
  businessType?: string
  address?: DealerAddress
}

export type SignInRequest = { email: string; password: string }

export type DealerSignupRequest = {
  businessName: string
  ownerName: string
  email: string
  password: string
  mobile: string
  address: { street: string; city: string; state: string; pincode: string; country: string }
  alternateMobile?: string
  gstNumber?: string
  businessType?: string
}

export type DealerLoginResponse = { dealer: Dealer; token?: string }
export type DealerMeResponse = { user: Dealer }
export type DealerSignupResponse = { approvalStatus: RegistrationStatus }
export type AuthSession = { token: string; dealer: Dealer }
