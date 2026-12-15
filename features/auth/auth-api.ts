import type { Dealer, DealerLoginResponse, DealerMeResponse, DealerSignupRequest, DealerSignupResponse, SignInRequest } from '@/features/services/auth-service'

export const API_BASE_URL = 'https://rktiles-backend.onrender.com/api/v1'

export class AuthApiError extends Error {
  status: number
  fieldErrors: Record<string, string>

  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'AuthApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

type ApiEnvelope<T> = {
  success?: boolean
  message?: string
  data?: T
  errors?: unknown
}

async function request<T>(path: string, options: { method: 'GET' | 'POST'; token?: string; body?: unknown }): Promise<ApiEnvelope<T>> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      credentials: 'omit',
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
      signal: controller.signal,
    })
    const payload = await response.json().catch(() => null) as ApiEnvelope<T> | null

    if (!response.ok || payload?.success === false) {
      throw new AuthApiError(
        response.status === 401 ? 'Invalid email or password.' : typeof payload?.message === 'string' ? payload.message : fallbackErrorMessage(response.status),
        response.status,
        getFieldErrors(payload?.errors),
      )
    }

    if (!payload) throw new AuthApiError('The server returned an unreadable response.', response.status)
    return payload
  } catch (error) {
    if (error instanceof AuthApiError) throw error
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AuthApiError('The request timed out. Please try again.', 0)
    }
    throw new AuthApiError('Unable to reach RK Tiles. Check your connection and try again.', 0)
  } finally {
    clearTimeout(timeout)
  }
}

function fallbackErrorMessage(status: number) {
  if (status === 401) return 'Invalid email or password.'
  if (status === 403) return 'Your dealer account is not approved or active yet.'
  if (status === 409) return 'An account with these details already exists.'
  if (status === 429) return 'Too many attempts. Please wait and try again.'
  if (status >= 500) return 'RK Tiles is temporarily unavailable. Please try again later.'
  return 'Unable to complete the request. Check your details and try again.'
}

function getFieldErrors(errors: unknown): Record<string, string> {
  if (!Array.isArray(errors)) return {}
  return errors.reduce<Record<string, string>>((result, item) => {
    if (item && typeof item.field === 'string' && typeof item.message === 'string') {
      result[item.field] = item.message
    }
    return result
  }, {})
}

export function isEligibleDealer(dealer: Dealer) {
  return dealer.role === 'dealer'
    && dealer.approvalStatus === 'approved'
    && dealer.accountStatus === 'active'
    && dealer.isActive === true
}

export function dealerAccessMessage(dealer: Dealer) {
  if (dealer.approvalStatus === 'pending') return 'Your dealer account is awaiting admin approval.'
  if (dealer.approvalStatus === 'rejected') return 'Your dealer registration was not approved. Please contact RK Tiles support.'
  if (dealer.role !== 'dealer') return 'This account does not have dealer access.'
  if (dealer.accountStatus !== 'active' || dealer.isActive === false) return 'Your dealer account is inactive. Please contact RK Tiles support.'
  return 'Your dealer account is not approved or active yet.'
}

export async function signIn(requestBody: SignInRequest) {
  const response = await request<DealerLoginResponse>('/auth/dealer/login', { method: 'POST', body: requestBody })
  const dealer = response.data?.dealer
  const token = response.data?.token

  if (!dealer) throw new AuthApiError('The login response did not include dealer details.', 0)
  if (typeof token !== 'string' || token.length === 0) {
    throw new AuthApiError('The login response did not include an authentication token.', 0)
  }
  if (!isEligibleDealer(dealer)) {
    await logout(token).catch(() => undefined)
    throw new AuthApiError(dealerAccessMessage(dealer), 403)
  }

  return { token, dealer }
}

export async function signUp(requestBody: DealerSignupRequest) {
  return request<DealerSignupResponse>('/auth/dealer/signup', { method: 'POST', body: requestBody })
}

export async function getCurrentDealer(token: string) {
  const response = await request<DealerMeResponse>('/auth/me', { method: 'GET', token })
  const dealer = response.data?.user
  if (!dealer) throw new AuthApiError('The session response did not include dealer details.', 0)
  if (!isEligibleDealer(dealer)) {
    await logout(token).catch(() => undefined)
    throw new AuthApiError(dealerAccessMessage(dealer), 403)
  }
  return dealer
}

export async function logout(token: string) {
  await request<null>('/auth/logout', { method: 'POST', token })
}
