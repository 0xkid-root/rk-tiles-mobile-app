'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import { AuthApiError, getCurrentDealer, signIn as signInRequest, signUp as signUpRequest, logout as logoutRequest } from '@/features/auth/auth-api'
import type { AuthSession, DealerSignupRequest, SignInRequest } from '@/features/services/auth-service'
import { useCatalogue } from '@/features/catalogue/catalogue-context'

const TOKEN_KEY = 'rk-tiles-dealer-token-v1'

async function readSavedToken() {
  return Platform.OS === 'web' ? null : SecureStore.getItemAsync(TOKEN_KEY)
}

async function saveToken(token: string, remember: boolean) {
  if (Platform.OS === 'web') return
  if (remember) await SecureStore.setItemAsync(TOKEN_KEY, token)
  else await SecureStore.deleteItemAsync(TOKEN_KEY)
}

async function clearSavedToken() {
  if (Platform.OS !== 'web') await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined)
}

export type SignOutResult = { serverLogout: 'success' | 'failed' | 'skipped' }

type AuthContextValue = {
  isReady: boolean
  session: AuthSession | null
  restoreError: string | null
  signIn: (request: SignInRequest, remember: boolean) => Promise<void>
  signUp: (request: DealerSignupRequest) => Promise<{ message: string }>
  signOut: () => Promise<SignOutResult>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { syncProfile, resetUserData, refreshCart } = useCatalogue()
  const [isReady, setIsReady] = useState(false)
  const [session, setSession] = useState<AuthSession | null>(null)
  const [restoreError, setRestoreError] = useState<string | null>(null)
  const signOutInFlightRef = useRef<Promise<SignOutResult> | null>(null)

  const activateSession = useCallback((nextSession: AuthSession) => {
    syncProfile(nextSession.dealer)
    setSession(nextSession)
    setRestoreError(null)
    void refreshCart(nextSession.token)
  }, [refreshCart, syncProfile])

  useEffect(() => {
    let mounted = true

    async function restore() {
      try {
        const token = await readSavedToken()
        if (!token) return
        const dealer = await getCurrentDealer(token)
        if (mounted) activateSession({ token, dealer })
      } catch (error) {
        if (error instanceof AuthApiError && (error.status === 401 || error.status === 403)) {
          await clearSavedToken()
          resetUserData()
        } else if (mounted) {
          setRestoreError(error instanceof Error ? error.message : 'Unable to restore your session.')
        }
      } finally {
        if (mounted) setIsReady(true)
      }
    }

    void restore()
    return () => { mounted = false }
  }, [activateSession, resetUserData])

  const signIn = useCallback(async (request: SignInRequest, remember: boolean) => {
    const nextSession = await signInRequest(request)
    await saveToken(nextSession.token, remember)
    activateSession(nextSession)
    setIsReady(true)
  }, [activateSession])

  const signUp = useCallback(async (request: DealerSignupRequest) => {
    const response = await signUpRequest(request)
    return {
      message: response.message || 'Your registration has been received.',
    }
  }, [])

  const signOut = useCallback(async (): Promise<SignOutResult> => {
    if (signOutInFlightRef.current) return signOutInFlightRef.current

    const task = (async (): Promise<SignOutResult> => {
      const token = session?.token ?? await readSavedToken().catch(() => null)
      // Clear local auth/session first so protected routes cannot remain accessible.
      setSession(null)
      setRestoreError(null)
      resetUserData()
      await clearSavedToken()
      if (!token) return { serverLogout: 'skipped' }
      try {
        await logoutRequest(token)
        return { serverLogout: 'success' }
      } catch {
        // Local session is already cleared; server-side logout failure should not keep the user signed in.
        return { serverLogout: 'failed' }
      }
    })()

    signOutInFlightRef.current = task
    try {
      return await task
    } finally {
      if (signOutInFlightRef.current === task) signOutInFlightRef.current = null
    }
  }, [resetUserData, session?.token])

  const value = useMemo<AuthContextValue>(() => ({ isReady, session, restoreError, signIn, signUp, signOut }), [isReady, session, restoreError, signIn, signUp, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
