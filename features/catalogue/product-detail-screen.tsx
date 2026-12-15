import { useEffect, useState } from 'react'
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ArrowLeft, Bookmark, BookmarkCheck, ChevronRight, ShieldCheck, ShoppingCart } from 'lucide-react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState, ErrorState, LoadingIndicator } from '@/components/ui/feedback'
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
  const [selectedImage, setSelectedImage] = useState(0)
  useEffect(() => setSelectedImage(0), [slug])

  const adding = !!product && cartMutatingId === `add:${product.id}`

  async function handleAddToCart() {
    if (!product || !session?.token) return
    try {
      await addToCart(session.token, product.id, 1)
      Alert.alert('Added to cart', `${product.name} was added to your cart.`)
    } catch (error) {
      Alert.alert('Could not add to cart', error instanceof Error ? error.message : 'Unable to add this product to your cart.')
    }
  }

  if (productState.isLoading) return <SafeAreaView style={styles.screen}><LoadingIndicator label="Loading product details..." /></SafeAreaView>
  if (productState.error || !product) return <SafeAreaView style={styles.screen}><View style={styles.state}>{productState.error ? <ErrorState title="Product unavailable" message={productState.error} /> : <EmptyState title="Product not found" message="This product may have been removed from the catalogue." />}{productState.error && <Pressable accessibilityRole="button" onPress={productState.retry} style={styles.retry}><Text style={styles.retryText}>Try again</Text></Pressable>}<Pressable accessibilityRole="button" onPress={() => router.replace('/products')} style={styles.primaryButton}><Text style={styles.buttonText}>Browse the collection</Text></Pressable></View></SafeAreaView>

  return <SafeAreaView edges={['top']} style={styles.screen}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}><View style={styles.content}>
    <View style={styles.topbar}><Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.roundButton}><ArrowLeft size={19} color={colors.primary} /></Pressable><Text style={styles.topTitle}>PRODUCT DETAILS</Text><Pressable accessibilityRole="button" accessibilityLabel={saved ? 'Remove bookmark' : 'Save product'} onPress={() => toggleBookmark(product.id)} style={styles.roundButton}>{saved ? <BookmarkCheck size={18} color={colors.primary} fill={colors.accent} /> : <Bookmark size={18} color={colors.primary} />}</Pressable></View>
    <View style={styles.hero}><Image source={gallery[selectedImage]} resizeMode="cover" style={styles.heroImage} accessibilityLabel={`${product.name} product image`} /><View style={styles.galleryCount}><Text style={styles.galleryCountText}>{selectedImage + 1} / {gallery.length}</Text></View></View>
    {gallery.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnails}>{gallery.map((image, index) => <Pressable key={index} accessibilityRole="button" accessibilityLabel={`View product image ${index + 1}`} accessibilityState={{ selected: selectedImage === index }} onPress={() => setSelectedImage(index)} style={[styles.thumbnailWrap, selectedImage === index && styles.thumbnailActive]}><Image source={image} style={styles.thumbnail} resizeMode="cover" accessibilityLabel={`${product.name}, image ${index + 1}`} /></Pressable>)}</ScrollView>}
    <View style={styles.nameRow}><View style={styles.nameBlock}><Text style={styles.eyebrow}>{product.isNew ? 'NEW ARRIVAL' : product.tag?.toUpperCase() ?? 'RK SIGNATURE'}</Text><Text style={styles.title}>{product.name}</Text>{!!product.sku && <Text style={styles.sku}>SKU {product.sku}</Text>}</View>{product.hasPrice !== false && <Text style={styles.price}>₹{product.price}<Text style={styles.priceUnit}> / sq. ft.</Text></Text>}</View>
    {!!product.description && <Text style={styles.description}>{product.description}</Text>}
    <View style={styles.specs}>{!!product.size && <Spec label="Size" value={product.size} />}{!!product.finish && <Spec label="Finish" value={product.finish} />}{!!product.surface && <Spec label="Surface" value={product.surface} />}{!!product.color && <Spec label="Color" value={product.color} />}{product.stockQuantity !== undefined && <Spec label="Stock quantity" value={String(product.stockQuantity)} />}</View>
    {product.stockQuantity !== undefined && <View style={styles.availability}><View style={[styles.stockDot, product.stockQuantity > 0 ? styles.stockAvailable : styles.stockUnavailable]} /><View style={styles.availabilityCopy}><Text style={styles.availableTitle}>{product.stockQuantity > 0 ? 'In stock' : 'Currently out of stock'}</Text><Text style={styles.availableText}>Stock information provided by RK Tiles.</Text></View><ChevronRight size={17} color={colors.muted} /></View>}
    <Pressable accessibilityRole="button" accessibilityLabel={`Add ${product.name} to cart`} disabled={adding} onPress={() => { void handleAddToCart() }} style={[styles.addToCart, adding && styles.addToCartDisabled]}><ShoppingCart size={18} color={colors.card} /><Text style={styles.addToCartText}>{adding ? 'Adding to cart...' : 'Add to cart'}</Text></Pressable>
    <View style={styles.quality}><ShieldCheck size={19} color={colors.secondary} /><Text style={styles.qualityText}>Quality checked for lasting performance.</Text></View>
  </View></ScrollView></SafeAreaView>
}

function Spec({ label, value }: { label: string; value: string }) { return <View style={styles.spec}><Text style={styles.specLabel}>{label}</Text><Text style={styles.specValue}>{value}</Text></View> }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, scroll: { paddingBottom: 30 }, content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20 }, topbar: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, roundButton: { width: 38, height: 38, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }, topTitle: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 }, hero: { height: 350, marginTop: 8, borderRadius: radii.lg, overflow: 'hidden', backgroundColor: colors.border }, heroImage: { width: '100%', height: '100%' }, galleryCount: { position: 'absolute', right: 13, bottom: 13, paddingHorizontal: 11, paddingVertical: 7, borderRadius: radii.pill, backgroundColor: 'rgba(20,43,74,0.8)' }, galleryCountText: { color: colors.card, fontSize: 11, fontWeight: '700' }, thumbnails: { flexDirection: 'row', gap: 9, marginTop: 12 }, thumbnailWrap: { width: 66, height: 62, padding: 2, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }, thumbnailActive: { borderWidth: 2, borderColor: colors.accent }, thumbnail: { width: '100%', height: '100%', borderRadius: radii.sm }, nameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, marginTop: 22 }, nameBlock: { flex: 1 }, eyebrow: { color: colors.secondary, fontSize: 9, fontWeight: '800', letterSpacing: 1.4 }, title: { color: colors.primary, fontSize: 27, fontWeight: '800', letterSpacing: -0.5, marginTop: 4 }, sku: { color: colors.muted, fontSize: 12, marginTop: 4 }, price: { color: colors.primary, fontSize: 18, fontWeight: '800', paddingBottom: 2 }, priceUnit: { color: colors.muted, fontSize: 10, fontWeight: '500' }, description: { color: colors.text, fontSize: 14, lineHeight: 22, marginTop: 16 }, specs: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 }, spec: { width: '48%', minHeight: 68, justifyContent: 'center', padding: 13, borderRadius: radii.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }, specLabel: { color: colors.muted, fontSize: 10, fontWeight: '700', letterSpacing: 0.7, textTransform: 'uppercase' }, specValue: { color: colors.primary, fontSize: 14, fontWeight: '700', marginTop: 5 }, availability: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 17, padding: 14, borderRadius: radii.md, backgroundColor: colors.card }, stockDot: { width: 10, height: 10, borderRadius: radii.pill }, stockAvailable: { backgroundColor: colors.secondary }, stockUnavailable: { backgroundColor: colors.error }, availabilityCopy: { flex: 1 }, availableTitle: { color: colors.primary, fontSize: 13, fontWeight: '800' }, availableText: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 3 }, addToCart: { marginTop: 18, minHeight: 50, borderRadius: radii.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9 }, addToCartDisabled: { opacity: 0.6 }, addToCartText: { color: colors.card, fontSize: 14, fontWeight: '800' }, quality: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 19, paddingBottom: 10 }, qualityText: { color: colors.secondary, fontSize: 12, fontWeight: '600' }, state: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }, retry: { padding: 10 }, retryText: { color: colors.secondary, fontWeight: '700' }, primaryButton: { marginTop: 12, paddingHorizontal: 18, paddingVertical: 13, borderRadius: radii.md, backgroundColor: colors.primary }, buttonText: { color: colors.card, fontSize: 13, fontWeight: '800' },
})
