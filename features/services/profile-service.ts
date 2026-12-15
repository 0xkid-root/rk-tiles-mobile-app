export type DealerProfile = {
  ownerName: string
  businessName: string
  email: string
  mobile: string
  alternateMobile: string
  dealerId: string
  gstNumber: string
  businessType: string
  approvalStatus: string
  accountStatus: string
  address: string
}

export type GetProfileResponse = { profile: DealerProfile }

export interface ProfileService {
  get(): Promise<GetProfileResponse>
}
