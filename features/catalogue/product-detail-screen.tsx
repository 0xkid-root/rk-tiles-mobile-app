import { useEffect, useState } from 'react'
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ArrowLeft, Bookmark, BookmarkCheck, ChevronRight, ShieldCheck, ShoppingCart } from 'lucide-react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ProductDetailSkeleton } from '@/components/catalogue/skeletons'
import { EmptyState, ErrorState } from '@/components/ui/feedback'
import { colors, radii } from '@/constants/theme'
import { useAuth } from '@/features/auth/auth-context'
import { useCatalogue } from '@/features/catalogue/catalogue-context'
import { useProduct } from '@/features/catalogue/use-catalogue-data'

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
  useEffect(() => { setActiveImage(0) }, [product?.id])

  async function handleAdd() {
    if (!product || !session?.token) return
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

  return <SafeAreaView edges={['top']} style={styles.screen}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
    <View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.circle}><ArrowLeft size={19} color={colors.primary} /></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`${saved ? 'Remove' : 'Save'} bookmark`} onPress={() => toggleBookmark(product.id)} style={styles.circle}>{saved ? <BookmarkCheck size={19} color={colors.primary} fill={colors.accent} /> : <Bookmark size={19} color={colors.primary} />}</Pressable></View>
    <View style={styles.heroWrap}><Image source={gallery[activeImage] ?? product.image} style={styles.hero} resizeMode="cover" />{product.tag ? <View style={styles.tag}><Text style={styles.tagText}>{product.tag}</Text></View> : null}</View>
    <View style={styles.thumbs}>{gallery.slice(0, 4).map((image, index) => <Pressable key={`${product.id}-${index}`} accessibilityRole="button" accessibilityLabel={`View image ${index + 1}`} onPress={() => setActiveImage(index)} style={[styles.thumbWrap, activeImage === index && styles.thumbActive]}><Image source={image} style={styles.thumb} resizeMode="cover" /></Pressable>)}</View>
    <View style={styles.content}>
      <Text style={styles.category}>{product.finish ? product.finish.toUpperCase() : 'TILE COLLECTION'}</Text>
      <Text style={styles.name}>{product.name}</Text>
      <Text style={styles.sku}>SKU {product.sku || 'N/A'}</Text>
      <View style={styles.priceRow}><Text style={styles.price}>{product.hasPrice !== false ? `₹${product.price}` : 'Price on request'}{product.hasPrice !== false ? <Text style={styles.per}> / sq. ft.</Text> : null}</Text><View style={styles.stock}><View style={styles.stockDot} /><Text style={styles.stockText}>{(product.stockQuantity ?? 0) > 0 ? 'Available' : 'Availability on request'}</Text></View></View>
      <Text style={styles.description}>{product.description}</Text>
      <Text style={styles.section}>Specifications</Text>
      <View style={styles.specs}><Spec label="Size" value={product.size || 'Not available'} /><Spec label="Finish" value={product.finish || 'Not available'} /><Spec label="Coverage" value={product.size || 'Not available'} /><Spec label="Application" value={(product.categoryIds?.length ? 'As per selected category' : 'General use')} last /></View>
      <View style={styles.assurance}><ShieldCheck size={18} color={colors.secondary} /><Text style={styles.assuranceText}>Quality checked and packed with care for your project.</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Add ${product.name} to cart`} disabled={cartMutatingId === `add:${product.id}`} onPress={() => { void handleAdd() }} style={({ pressed }) => [styles.addButton, cartMutatingId === `add:${product.id}` && styles.addButtonDisabled, pressed && cartMutatingId !== `add:${product.id}` && { opacity: 0.92 }]}><ShoppingCart size={18} color={colors.card} /><Text style={styles.addButtonText}>{cartMutatingId === `add:${product.id}` ? 'Adding...' : 'Add to cart'}</Text><ChevronRight size={18} color={colors.card} /></Pressable>
      {productState.error ? <Pressable accessibilityRole="button" onPress={productState.retry} style={styles.retryInline}><Text style={styles.retryInlineText}>Could not refresh this product. Tap to retry.</Text></Pressable> : null}
    </View>
  </ScrollView></SafeAreaView>
}

function Spec({ label, value, last = false }: { label: string; value: string; last?: boolean }) { return <View style={[styles.specRow, !last && styles.specDivider]}><Text style={styles.specLabel}>{label}</Text><Text style={styles.specValue}>{value}</Text></View> }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, scroll: { paddingBottom: 36 },
  header: { position: 'absolute', top: 10, left: 20, right: 20, zIndex: 10, flexDirection: 'row', justifyContent: 'space-between' }, circle: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  heroWrap: { marginHorizontal: 20, marginTop: 10, borderRadius: radii.lg, overflow: 'hidden', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }, hero: { width: '100%', height: 360 }, tag: { position: 'absolute', left: 14, top: 14, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radii.pill, backgroundColor: colors.card }, tagText: { color: colors.primary, fontSize: 10, fontWeight: '800' },
  thumbs: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginTop: 12 }, thumbWrap: { borderRadius: radii.md, borderWidth: 2, borderColor: 'transparent', overflow: 'hidden' }, thumbActive: { borderColor: colors.accent }, thumb: { width: 66, height: 66, backgroundColor: colors.card },
  content: { paddingHorizontal: 20, paddingTop: 20 }, category: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 }, name: { color: colors.primary, fontSize: 30, lineHeight: 36, fontWeight: '800', marginTop: 7, letterSpacing: -0.5 }, sku: { color: colors.muted, fontSize: 12, marginTop: 5 },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 14 }, price: { color: colors.primary, fontSize: 24, fontWeight: '800' }, per: { color: colors.muted, fontSize: 13, fontWeight: '500' }, stock: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: colors.card, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border }, stockDot: { width: 7, height: 7, borderRadius: radii.pill, backgroundColor: colors.secondary }, stockText: { color: colors.secondary, fontSize: 10, fontWeight: '700' },
  description: { color: colors.muted, fontSize: 14, lineHeight: 22, marginTop: 16 }, section: { color: colors.primary, fontSize: 16, fontWeight: '800', marginTop: 24, marginBottom: 11 },
  specs: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 15 }, specRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 14, paddingVertical: 13 }, specDivider: { borderBottomWidth: 1, borderBottomColor: colors.border }, specLabel: { color: colors.muted, fontSize: 13 }, specValue: { flex: 1, textAlign: 'right', color: colors.text, fontSize: 13, fontWeight: '600' },
  assurance: { flexDirection: 'row', gap: 10, marginTop: 16, padding: 14, borderRadius: radii.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }, assuranceText: { flex: 1, color: colors.secondary, fontSize: 12, lineHeight: 18, fontWeight: '500' },
  addButton: { marginTop: 18, minHeight: 52, borderRadius: radii.md, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }, addButtonDisabled: { opacity: 0.65 }, addButtonText: { color: colors.card, fontSize: 15, fontWeight: '800' },
  retryInline: { marginTop: 12, alignSelf: 'center' }, retryInlineText: { color: colors.secondary, fontSize: 12, fontWeight: '700' },
})

