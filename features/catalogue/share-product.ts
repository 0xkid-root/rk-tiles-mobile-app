import { Alert, Share } from 'react-native'
import { Directory, File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import type { Product } from '@/features/catalogue/types'

// Web storefront route structure is /products/[slug] (from RK Tiles web app reference).
// Base URL is configurable; if not set we omit the link rather than sharing a broken URL.
const STOREFRONT_BASE_URL = (process.env.EXPO_PUBLIC_STOREFRONT_URL || '').replace(/\/+$/, '')

export function getProductUrl(product: Product): string | null {
  const slug = product.slug?.trim()
  if (!slug || !STOREFRONT_BASE_URL) return null
  return `${STOREFRONT_BASE_URL}/products/${encodeURIComponent(slug)}`
}

function getImageExtension(url: string, contentType?: string | null): string {
  const ct = (contentType || '').toLowerCase()
  if (ct.includes('png')) return 'png'
  if (ct.includes('webp')) return 'webp'
  if (ct.includes('jpeg') || ct.includes('jpg')) return 'jpg'
  const clean = url.split('?')[0].split('#')[0].toLowerCase()
  const match = clean.match(/\.([a-z0-9]{3,4})$/)
  if (match) {
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1]
    if (['jpg', 'png', 'webp'].includes(ext)) return ext
  }
  return 'jpg'
}

function getMimeType(ext: string) {
  if (ext === 'png') return 'image/png'
  if (ext === 'webp') return 'image/webp'
  return 'image/jpeg'
}

export function buildProductShareMessage(product: Product): string {
  const productUrl = getProductUrl(product)
  const lines: string[] = ['Check out this tile from RK Tiles!', '']
  lines.push(`Product: ${product.name}`)

  const sku = product.sku?.trim()
  if (sku) lines.push(`SKU: ${sku}`)

  const category = product.categoryName?.trim()
  if (category) lines.push(`Category: ${category}`)

  if (product.hasPrice !== false && typeof product.price === 'number' && Number.isFinite(product.price)) {
    lines.push(`Price: Rs. ${product.price}`)
  }

  const size = product.size?.trim()
  if (size) lines.push(`Size: ${size}`)

  const finish = product.finish?.trim()
  if (finish) lines.push(`Finish: ${finish}`)

  const description = product.description?.trim()
  if (description) {
    lines.push('')
    lines.push(description)
  }

  if (productUrl) {
    lines.push('')
    lines.push('View Product:')
    lines.push(productUrl)
  }

  return lines.join('\n')
}

async function getLocalShareImage(imageUrl: string): Promise<{ uri: string; mimeType: string; uti: string } | null> {
  const trimmed = imageUrl.trim()
  if (!/^https?:\/\//i.test(trimmed)) return null

  try {
    const shareDir = new Directory(Paths.cache, 'product-share')
    if (!shareDir.exists) shareDir.create({ intermediates: true, idempotent: true })

    // Best-effort cleanup of previous temp files (avoid cache buildup; no gallery save).
    try {
      for (const entry of shareDir.list()) {
        if (entry instanceof File) entry.delete()
      }
    } catch {
      // ignore cleanup errors
    }

    const extGuess = getImageExtension(trimmed)
    const tempFile = new File(shareDir, `product-${Date.now()}-${Math.random().toString(36).slice(2)}.${extGuess}`)
    try {
      const downloaded = await File.downloadFileAsync(trimmed, tempFile, { idempotent: true })
      const ext = getImageExtension(trimmed)
      return { uri: downloaded.uri, mimeType: getMimeType(ext), uti: ext === 'png' ? 'public.png' : ext === 'webp' ? 'public.webp' : 'public.jpeg' }
    } catch {
      try { if (tempFile.exists) tempFile.delete() } catch { /* ignore */ }
      const response = await fetch(trimmed)
      if (!response.ok) return null
      const contentType = response.headers.get('content-type')
      const ext = getImageExtension(trimmed, contentType)
      const bytes = new Uint8Array(await response.arrayBuffer())
      if (!bytes.length) return null
      const file = new File(shareDir, `product-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`)
      file.create({ intermediates: true, overwrite: true })
      file.write(bytes)
      return { uri: file.uri, mimeType: getMimeType(ext), uti: ext === 'png' ? 'public.png' : ext === 'webp' ? 'public.webp' : 'public.jpeg' }
    }
  } catch {
    return null
  }
}

async function shareText(message: string, dialogTitle: string, url: string | null) {
  await Share.share(
    {
      message,
      title: dialogTitle,
      ...(url ? { url } : {}),
    },
    { dialogTitle },
  )
}

export async function shareProduct(product: Product): Promise<void> {
  const dialogTitle = `Share ${product.name}`
  const message = buildProductShareMessage(product)
  const productUrl = getProductUrl(product)
  const imageUrl = product.imageUrl?.trim()

  // Prefer sharing the actual product image (downloaded to cache) via native share sheet.
  if (imageUrl && /^https?:\/\//i.test(imageUrl)) {
    const localImage = await getLocalShareImage(imageUrl)
    if (localImage) {
      try {
        const available = await Sharing.isAvailableAsync()
        if (available) {
          await Sharing.shareAsync(localImage.uri, {
            mimeType: localImage.mimeType,
            UTI: localImage.uti,
            dialogTitle,
          })
          return
        }
      } catch {
        // Fall through to text sharing.
      }
    }
  }

  // Graceful fallback: share product information + URL (no broken image/link).
  try {
    await shareText(message, dialogTitle, productUrl)
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unable to share this product right now.'
    Alert.alert('Share failed', msg)
  }
}
