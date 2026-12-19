import { useEffect, useState } from 'react'
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ArrowLeft, Bookmark, BookmarkCheck, ChevronRight, Share2, ShieldCheck, ShoppingCart } from 'lucide-react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ProductDetailSkeleton } from '@/components/catalogue/skeletons'
import { EmptyState, ErrorState } from '@/components/ui/feedback'
import { colors, radii } from '@/constants/theme'
import { useAuth } from '@/features/auth/auth-context'
import { useCatalogue } from '@/features/catalogue/catalogue-context'
import { getStockInfo } from '@/features/catalogue/stock'
import { shareProduct } from '@/features/catalogue/share-product'
import { useProduct } from '@/features/catalogue/use-catalogue-data'

function stockTone(status: ReturnType<typeof getStockInfo>['status']) {
  switch (status) {
    case 'in_stock': return { bg: '#ECF8F0', border: '#CFE8D7', text: '#1E7A45', dot: '#1E7A45' }
    case 'low_stock': return { bg: '#FFF8E8', border: '#F2E2B8', text: '#8A6200', dot: '#D89B00' }
    case 'out_of_stock': return { bg: '#FFF3F3', border: '#F2DADA', text: colors.error, dot: colors.error }
    default: return { bg: colors.background, border: colors.border, text: colors.muted, dot: colors.muted }
  }
}

export function ProductDetailScreen() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const slug = typeof id === 'string' ? id : ''
  const productState = useProduct(slug)
  const product = productState.data
  const { session } = useAuth()
  const { isBookmarked, toggleBookmark, addToCart, cartMutatingId } = useCatalogue()
  const saved = product ? isBookmarked(product.id) : false
  const gallery = product ? (product.images?.length ? product.images : [product.image, product.galleryImage]) : []
  const [activeImage, setActiveImage] = useState(0)
  const [sharing, setSharing] = useState(false)
  useEffect(() => { setActiveImage(0) }, [product?.id])

  async function handleShare() {
    if (!product || sharing) return
    setSharing(true)
    try {
      await shareProduct(product)
    } finally {
      setSharing(false)
    }
  }

  async function handleAdd() {
    if (!product || !session?.token) return
    const stock = getStockInfo(product.stockQuantity, product.lowStockThreshold)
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

  const showSkeleton = productState.isLoading && !product
  if (showSkeleton) return <SafeAreaView edges={['top']} style={styles.screen}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}><ProductDetailSkeleton /></ScrollView></SafeAreaView>
  if (productState.error && !product) return <SafeAreaView edges={['top']} style={styles.screen}><ErrorState title="Product unavailable" message={productState.error} /></SafeAreaView>
  if (!product) return <SafeAreaView edges={['top']} style={styles.screen}><EmptyState title="Product not found" message="This tile is not available right now." /></SafeAreaView>

  const stock = getStockInfo(product.stockQuantity, product.lowStockThreshold)
  const tone = stockTone(stock.status)

  return <SafeAreaView edges={['top']} style={styles.screen}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.circle}><ArrowLeft size={19} color={colors.primary} /></Pressable>
      <View style={styles.headerActions}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Share ${product.name}`} disabled={sharing} onPress={() => { void handleShare() }} style={({ pressed }) => [styles.circle, sharing && styles.circleDisabled, pressed && !sharing && styles.pressed]}><Share2 size={18} color={colors.primary} /></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${saved ? 'Remove' : 'Save'} bookmark`} onPress={() => toggleBookmark(product.id)} style={({ pressed }) => [styles.circle, pressed && styles.pressed]}>{saved ? <BookmarkCheck size={19} color={colors.primary} fill={colors.accent} /> : <Bookmark size={19} color={colors.primary} />}</Pressable>
      </View>
    </View>
    <View style={styles.heroWrap}><Image source={gallery[activeImage] ?? product.image} style={styles.hero} resizeMode="cover" />{product.tag ? <View style={styles.tag}><Text style={styles.tagText}>{product.tag}</Text></View> : null}</View>
    <View style={styles.thumbs}>{gallery.slice(0, 4).map((image, index) => <Pressable key={`${product.id}-${index}`} accessibilityRole="button" accessibilityLabel={`View image ${index + 1}`} onPress={() => setActiveImage(index)} style={[styles.thumbWrap, activeImage === index && styles.thumbActive]}><Image source={image} style={styles.thumb} resizeMode="cover" /></Pressable>)}</View>
    <View style={styles.content}>
      <Text style={styles.category}>{product.finish ? product.finish.toUpperCase() : 'TILE COLLECTION'}</Text>
      <Text style={styles.name}>{product.name}</Text>
      <Text style={styles.sku}>SKU {product.sku || 'N/A'}</Text>
      <View style={styles.priceRow}>
        <Text style={styles.price}>{product.hasPrice !== false ? `Rs. ${product.price}` : 'Price on request'}{product.hasPrice !== false ? <Text style={styles.per}> / sq. ft.</Text> : null}</Text>
      </View>

      <View style={[styles.stockCard, { borderColor: tone.border, backgroundColor: tone.bg }]}>
        <View style={styles.stockCardHeader}>
          <View style={[styles.stockDot, { backgroundColor: tone.dot }]} />
          <Text style={[styles.stockLabel, { color: tone.text }]}>{stock.label}</Text>
        </View>
        <Text style={styles.stockDetail}>
          {stock.quantity === null
            ? 'Available quantity is currently unavailable.'
            : stock.isOutOfStock
              ? 'Currently unavailable. 0 Box available.'
              : stock.isLowStock
                ? `Only ${stock.quantity} ${stock.quantity === 1 ? 'Box' : 'Box'} left.`
                : `${stock.quantity} ${stock.quantity === 1 ? 'Box' : 'Box'} available.`}
        </Text>
      </View>

      <Text style={styles.description}>{product.description}</Text>
      <Text style={styles.section}>Specifications</Text>
      <View style={styles.specs}><Spec label="Size" value={product.size || 'Not available'} /><Spec label="Finish" value={product.finish || 'Not available'} /><Spec label="Coverage" value={product.size || 'Not available'} /><Spec label="Application" value={(product.categoryIds?.length ? 'As per selected category' : 'General use')} last /></View>
      <View style={styles.assurance}><ShieldCheck size={18} color={colors.secondary} /><Text style={styles.assuranceText}>Quality checked and packed with care for your project.</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel={stock.isOutOfStock ? `${product.name} is out of stock` : `Add ${product.name} to cart`} disabled={cartMutatingId === `add:${product.id}` || stock.isOutOfStock} onPress={() => { void handleAdd() }} style={({ pressed }) => [styles.addButton, (cartMutatingId === `add:${product.id}` || stock.isOutOfStock) && styles.addButtonDisabled, pressed && cartMutatingId !== `add:${product.id}` && !stock.isOutOfStock && { opacity: 0.92 }]}><ShoppingCart size={18} color={colors.card} /><Text style={styles.addButtonText}>{cartMutatingId === `add:${product.id}` ? 'Adding...' : stock.isOutOfStock ? 'Out of stock' : 'Add to cart'}</Text><ChevronRight size={18} color={colors.card} /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Share ${product.name}`} disabled={sharing} onPress={() => { void handleShare() }} style={({ pressed }) => [styles.shareButton, sharing && styles.shareButtonDisabled, pressed && !sharing && styles.pressed]}><Share2 size={17} color={colors.primary} /><Text style={styles.shareButtonText}>{sharing ? 'Preparing share...' : 'Share product'}</Text></Pressable>
      {productState.error ? <View style={styles.retryInline}><Text style={styles.retryInlineText}>Could not refresh this product. Showing last available details.</Text></View> : null}
    </View>
  </ScrollView></SafeAreaView>
}

function Spec({ label, value, last = false }: { label: string; value: string; last?: boolean }) { return <View style={[styles.specRow, !last && styles.specDivider]}><Text style={styles.specLabel}>{label}</Text><Text style={styles.specValue}>{value}</Text></View> }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, scroll: { paddingBottom: 36 },
  header: { position: 'absolute', top: 10, left: 20, right: 20, zIndex: 10, flexDirection: 'row', justifyContent: 'space-between' },
  headerActions: { flexDirection: 'row', gap: 10 },
  circle: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  circleDisabled: { opacity: 0.55 },
  pressed: { opacity: 0.85 },
  heroWrap: { marginHorizontal: 20, marginTop: 10, borderRadius: radii.lg, overflow: 'hidden', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }, hero: { width: '100%', height: 360 }, tag: { position: 'absolute', left: 14, top: 14, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radii.pill, backgroundColor: colors.card }, tagText: { color: colors.primary, fontSize: 10, fontWeight: '800' },
  thumbs: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginTop: 12 }, thumbWrap: { borderRadius: radii.md, borderWidth: 2, borderColor: 'transparent', overflow: 'hidden' }, thumbActive: { borderColor: colors.accent }, thumb: { width: 66, height: 66, backgroundColor: colors.card },
  content: { paddingHorizontal: 20, paddingTop: 20 }, category: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 }, name: { color: colors.primary, fontSize: 30, lineHeight: 36, fontWeight: '800', marginTop: 7, letterSpacing: -0.5 }, sku: { color: colors.muted, fontSize: 12, marginTop: 5 },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 14 }, price: { color: colors.primary, fontSize: 24, fontWeight: '800' }, per: { color: colors.muted, fontSize: 13, fontWeight: '500' },
  stockCard: { marginTop: 14, padding: 14, borderRadius: radii.md, borderWidth: 1 },
  stockCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stockDot: { width: 8, height: 8, borderRadius: radii.pill },
  stockLabel: { fontSize: 13, fontWeight: '800' },
  stockDetail: { color: colors.text, fontSize: 13, lineHeight: 19, marginTop: 6 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 22, marginTop: 16 }, section: { color: colors.primary, fontSize: 16, fontWeight: '800', marginTop: 24, marginBottom: 11 },
  specs: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 15 }, specRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 14, paddingVertical: 13 }, specDivider: { borderBottomWidth: 1, borderBottomColor: colors.border }, specLabel: { color: colors.muted, fontSize: 13 }, specValue: { flex: 1, textAlign: 'right', color: colors.text, fontSize: 13, fontWeight: '600' },
  assurance: { flexDirection: 'row', gap: 10, marginTop: 16, padding: 14, borderRadius: radii.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }, assuranceText: { flex: 1, color: colors.secondary, fontSize: 12, lineHeight: 18, fontWeight: '500' },
  addButton: { marginTop: 18, minHeight: 52, borderRadius: radii.md, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }, addButtonDisabled: { opacity: 0.65 }, addButtonText: { color: colors.card, fontSize: 15, fontWeight: '800' },
  shareButton: { marginTop: 12, minHeight: 48, borderRadius: radii.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  shareButtonDisabled: { opacity: 0.6 },
  shareButtonText: { color: colors.primary, fontSize: 14, fontWeight: '800' },
  retryInline: { marginTop: 12, alignSelf: 'center' }, retryInlineText: { color: colors.secondary, fontSize: 12, fontWeight: '700', textAlign: 'center' },
})
