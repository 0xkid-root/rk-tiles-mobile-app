'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { addCartItem, clearCart as clearCartApi, getCart, getCartProductId, removeCartItem, updateCartItem, type Cart } from '@/features/catalogue/cart-api'
import type { Dealer } from '@/features/services/auth-service'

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

type CatalogueContextValue = {
  bookmarks: string[]
  cart: Cart
  cartCount: number
  cartLoading: boolean
  cartError: string | null
  cartMutatingId: string | null
  profile: DealerProfile
  isBookmarked: (id: string) => boolean
  toggleBookmark: (id: string) => void
  refreshCart: (token: string) => Promise<void>
  addToCart: (token: string, productId: string, quantity?: number) => Promise<void>
  updateCartQuantity: (token: string, productId: string, quantity: number) => Promise<void>
  removeFromCart: (token: string, productId: string) => Promise<void>
  clearCart: (token: string) => Promise<void>
  syncProfile: (dealer: Dealer | null) => void
  resetUserData: () => void
}

const EMPTY_CART: Cart = { items: [], totalUniqueProducts: 0, totalQuantity: 0, distinctCategoriesCount: 0 }
const EMPTY_PROFILE: DealerProfile = { ownerName: '', businessName: '', email: '', mobile: '', alternateMobile: '', dealerId: '', gstNumber: '', businessType: '', approvalStatus: '', accountStatus: '', address: '' }

const CatalogueContext = createContext<CatalogueContextValue | null>(null)

function formatAddress(dealer: Dealer) {
  const address = dealer.address
  if (!address) return ''
  return [address.street, address.city, address.state, address.pincode, address.country].map((part) => (typeof part === 'string' ? part.trim() : '')).filter(Boolean).join(', ')
}

function toProfile(dealer: Dealer | null): DealerProfile {
  if (!dealer) return EMPTY_PROFILE
  return {
    ownerName: dealer.ownerName ?? '',
    businessName: dealer.businessName ?? '',
    email: dealer.email ?? '',
    mobile: dealer.mobile ?? '',
    alternateMobile: dealer.alternateMobile ?? '',
    dealerId: dealer.dealerId ?? '',
    gstNumber: dealer.gstNumber ?? '',
    businessType: dealer.businessType ?? '',
    approvalStatus: dealer.approvalStatus ?? '',
    accountStatus: dealer.accountStatus ?? '',
    address: formatAddress(dealer),
  }
}

export function CatalogueProvider({ children }: { children: ReactNode }) {
  const [bookmarks, setBookmarks] = useState<string[]>([])
  const [cart, setCart] = useState<Cart>(EMPTY_CART)
  const [cartLoading, setCartLoading] = useState(false)
  const [cartError, setCartError] = useState<string | null>(null)
  const [cartMutatingId, setCartMutatingId] = useState<string | null>(null)
  const [profile, setProfile] = useState<DealerProfile>(EMPTY_PROFILE)
  const sessionGenerationRef = useRef(0)

  const syncProfile = useCallback((dealer: Dealer | null) => setProfile(toProfile(dealer)), [])
  const resetUserData = useCallback(() => {
    sessionGenerationRef.current += 1
    setBookmarks([])
    setCart(EMPTY_CART)
    setCartError(null)
    setCartLoading(false)
    setCartMutatingId(null)
    setProfile(EMPTY_PROFILE)
  }, [])

  const refreshCart = useCallback(async (token: string) => {
    const generation = sessionGenerationRef.current
    setCartLoading(true)
    setCartError(null)
    try {
      const nextCart = await getCart(token)
      if (sessionGenerationRef.current !== generation) return
      setCart(nextCart)
    } catch (error) {
      if (sessionGenerationRef.current !== generation) return
      setCartError(error instanceof Error ? error.message : 'Unable to load your cart.')
    } finally {
      if (sessionGenerationRef.current === generation) setCartLoading(false)
    }
  }, [])

  const runMutation = useCallback(async (key: string, action: () => Promise<Cart>) => {
    const generation = sessionGenerationRef.current
    setCartMutatingId(key)
    setCartError(null)
    try {
      const nextCart = await action()
      if (sessionGenerationRef.current !== generation) return
      setCart(nextCart)
    } catch (error) {
      if (sessionGenerationRef.current !== generation) return
      const message = error instanceof Error ? error.message : 'Unable to update your cart.'
      setCartError(message)
      throw error
    } finally {
      if (sessionGenerationRef.current === generation) setCartMutatingId(null)
    }
  }, [])

  const addToCart = useCallback(async (token: string, productId: string, quantity = 1) => {
    await runMutation(`add:${productId}`, () => addCartItem(token, productId, quantity))
  }, [runMutation])

  const updateCartQuantity = useCallback(async (token: string, productId: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1) return
    await runMutation(`update:${productId}`, () => updateCartItem(token, productId, quantity))
  }, [runMutation])

  const removeFromCart = useCallback(async (token: string, productId: string) => {
    await runMutation(`remove:${productId}`, () => removeCartItem(token, productId))
  }, [runMutation])

  const clearCart = useCallback(async (token: string) => {
    await runMutation('clear', () => clearCartApi(token))
  }, [runMutation])

  const cartCount = cart.totalQuantity || cart.items.reduce((sum, item) => sum + (typeof item.quantity === 'number' ? item.quantity : 0), 0)

  const value = useMemo<CatalogueContextValue>(() => ({
    bookmarks,
    cart,
    cartCount,
    cartLoading,
    cartError,
    cartMutatingId,
    profile,
    isBookmarked: (id) => bookmarks.includes(id),
    toggleBookmark: (id) => setBookmarks((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]),
    refreshCart,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    syncProfile,
    resetUserData,
  }), [bookmarks, cart, cartCount, cartLoading, cartError, cartMutatingId, profile, refreshCart, addToCart, updateCartQuantity, removeFromCart, clearCart, syncProfile, resetUserData])

  return <CatalogueContext.Provider value={value}>{children}</CatalogueContext.Provider>
}

export function useCatalogue() {
  const value = useContext(CatalogueContext)
  if (!value) throw new Error('useCatalogue must be used inside CatalogueProvider')
  return value
}

export function getCartLineProductId(item: { product: Cart['items'][number]['product'] }) {
  return getCartProductId(item as Cart['items'][number])
}
