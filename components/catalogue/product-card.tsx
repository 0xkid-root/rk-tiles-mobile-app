import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { useState } from 'react'
import { ArrowUpRight, Bookmark, BookmarkCheck, Share2, ShoppingCart } from 'lucide-react-native'
import { colors, radii } from '@/constants/theme'
import type { Product } from '@/features/catalogue/types'
import { getStockInfo } from '@/features/catalogue/stock'
import { useAuth } from '@/features/auth/auth-context'
import { useCatalogue } from '@/features/catalogue/catalogue-context'
import { shareProduct } from '@/features/catalogue/share-product'

function stockTone(status: ReturnType<typeof getStockInfo>['status']) {
  switch (status) {
    case 'in_stock': return { bg: '#ECF8F0', border: '#CFE8D7', text: '#1E7A45', dot: '#1E7A45' }
    case 'low_stock': return { bg: '#FFF8E8', border: '#F2E2B8', text: '#8A6200', dot: '#D89B00' }
    case 'out_of_stock': return { bg: '#FFF3F3', border: '#F2DADA', text: colors.error, dot: colors.error }
    default: return { bg: colors.background, border: colors.border, text: colors.muted, dot: colors.muted }
  }
}

export function ProductCard({ product, onPress }: { product: Product; onPress: () => void }) {
  const { session } = useAuth()
  const { isBookmarked, toggleBookmark, addToCart, cartMutatingId } = useCatalogue()
  const saved = isBookmarked(product.id)
  const adding = cartMutatingId === `add:${product.id}`
  const stock = getStockInfo(product.stockQuantity, product.lowStockThreshold)
  const tone = stockTone(stock.status)
  const [sharing, setSharing] = useState(false)

  async function handleAdd() {
    if (!session?.token) return
    if (stock.isOutOfStock) {
      Alert.alert('Out of stock', `${product.name} is currently unavailable.`)
      return
    }
    try {
      await addToCart(session.token, product.id, 1)
      Alert.alert('Added to cart', `${product.name} was added to your cart.`)
    } catch (error) {
      Alert.alert('Could not add to cart', error instanceof Error ? error.message : 'Unable to add this product to your cart.')
    }
  }

  async function handleShare() {
    if (sharing) return
    setSharing(true)
    try {
      await shareProduct(product)
    } finally {
      setSharing(false)
    }
  }

  return <View style={styles.card}>
    <View style={styles.imageWrap}>
      <Pressable accessibilityRole="button" accessibilityLabel={`View ${product.name}`} onPress={onPress} style={styles.imageAction}>
        <Image source={product.image} style={styles.image} resizeMode="cover" />
        {!!product.tag && <View style={styles.tag}><Text numberOfLines={1} style={styles.tagText}>{product.tag}</Text></View>}
      </Pressable>
      <View style={styles.imageActions}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Share ${product.name}`} disabled={sharing} onPress={() => { void handleShare() }} style={({ pressed }) => [styles.iconButton, pressed && !sharing && styles.pressed, sharing && styles.iconButtonDisabled]}>
          <Share2 size={16} color={colors.primary} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${saved ? 'Remove' : 'Save'} ${product.name} bookmark`} onPress={() => toggleBookmark(product.id)} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
          {saved ? <BookmarkCheck size={17} color={colors.primary} fill={colors.accent} /> : <Bookmark size={17} color={colors.primary} />}
        </Pressable>
      </View>
    </View>
    <View style={styles.details}>
      <Pressable accessibilityRole="button" accessibilityLabel={`View ${product.name} details`} onPress={onPress} style={({ pressed }) => [styles.detailsAction, pressed && styles.pressed]}>
        <View style={styles.titleRow}><Text numberOfLines={1} style={styles.name}>{product.name}</Text><ArrowUpRight size={15} color={colors.muted} /></View>
        <Text numberOfLines={1} style={styles.sku}>SKU {product.sku || 'N/A'}</Text>
        <View style={styles.metaRow}>
          <Text numberOfLines={1} style={styles.price}>{product.hasPrice !== false ? `Rs. ${product.price}` : 'Price on request'}{product.hasPrice !== false ? <Text style={styles.per}> / sq. ft.</Text> : null}</Text>
          {!!product.size && <Text numberOfLines={1} style={styles.size}>{product.size.split(' x ')[0]} mm</Text>}
        </View>
        <Text numberOfLines={1} style={styles.finish}>{product.finish ? `${product.finish} finish` : 'Finish details unavailable'}</Text>
        <View style={[styles.stockBadge, { backgroundColor: tone.bg, borderColor: tone.border }]}>
          <View style={[styles.stockDot, { backgroundColor: tone.dot }]} />
          <Text numberOfLines={1} style={[styles.stockText, { color: tone.text }]}>{stock.detail}</Text>
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={stock.isOutOfStock ? `${product.name} is out of stock` : `Add ${product.name} to cart`} disabled={adding || stock.isOutOfStock} onPress={() => { void handleAdd() }} style={({ pressed }) => [styles.addButton, (adding || stock.isOutOfStock) && styles.addButtonDisabled, pressed && !adding && !stock.isOutOfStock && styles.pressed]}>
        <ShoppingCart size={14} color={colors.card} />
        <Text style={styles.addButtonText}>{adding ? 'Adding...' : stock.isOutOfStock ? 'Out of stock' : 'Add to cart'}</Text>
      </Pressable>
    </View>
  </View>
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 0, width: '100%', backgroundColor: colors.card, borderRadius: radii.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  pressed: { opacity: 0.92 },
  imageWrap: { height: 158, position: 'relative', backgroundColor: colors.background },
  imageAction: { ...StyleSheet.absoluteFill },
  image: { width: '100%', height: '100%', backgroundColor: colors.border },
  tag: { position: 'absolute', top: 10, left: 10, backgroundColor: colors.card, paddingHorizontal: 9, paddingVertical: 5, borderRadius: radii.pill, maxWidth: '56%' },
  tagText: { color: colors.primary, fontSize: 10, fontWeight: '700' },
  imageActions: { position: 'absolute', top: 9, right: 9, flexDirection: 'row', gap: 6 },
  iconButton: { width: 32, height: 32, borderRadius: radii.pill, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  iconButtonDisabled: { opacity: 0.55 },
  details: { padding: 12, gap: 8 },
  detailsAction: { gap: 5 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 5 },
  name: { flex: 1, color: colors.primary, fontSize: 15, fontWeight: '700' },
  sku: { color: colors.muted, fontSize: 11, letterSpacing: 0.2 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 6, marginTop: 2 },
  price: { flexShrink: 1, color: colors.primary, fontSize: 14, fontWeight: '800' },
  per: { color: colors.muted, fontSize: 10, fontWeight: '500' },
  size: { flexShrink: 1, color: colors.muted, fontSize: 10, textAlign: 'right' },
  finish: { color: colors.secondary, fontSize: 11, fontWeight: '600' },
  stockBadge: { marginTop: 4, minHeight: 26, borderRadius: radii.pill, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 5, flexDirection: 'row', alignItems: 'center', gap: 6 },
  stockDot: { width: 6, height: 6, borderRadius: radii.pill },
  stockText: { flex: 1, fontSize: 10, fontWeight: '700' },
  addButton: { minHeight: 36, borderRadius: radii.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 7 },
  addButtonDisabled: { opacity: 0.6 },
  addButtonText: { color: colors.card, fontSize: 12, fontWeight: '800' },
})
