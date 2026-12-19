import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { Bookmark, BookmarkCheck, ArrowUpRight, ShoppingCart } from 'lucide-react-native'
import { colors, radii } from '@/constants/theme'
import type { Product } from '@/features/catalogue/types'
import { useAuth } from '@/features/auth/auth-context'
import { useCatalogue } from '@/features/catalogue/catalogue-context'

export function ProductCard({ product, onPress }: { product: Product; onPress: () => void }) {
  const { session } = useAuth()
  const { isBookmarked, toggleBookmark, addToCart, cartMutatingId } = useCatalogue()
  const saved = isBookmarked(product.id)
  const adding = cartMutatingId === `add:${product.id}`

  async function handleAdd() {
    if (!session?.token) return
    try {
      await addToCart(session.token, product.id, 1)
      Alert.alert('Added to cart', `${product.name} was added to your cart.`)
    } catch (error) {
      Alert.alert('Could not add to cart', error instanceof Error ? error.message : 'Unable to add this product to your cart.')
    }
  }

  return <View style={styles.card}>
    <View style={styles.imageWrap}>
      <Pressable accessibilityRole="button" accessibilityLabel={`View ${product.name}`} onPress={onPress} style={styles.imageAction}>
        <Image source={product.image} style={styles.image} resizeMode="cover" />
        {!!product.tag && <View style={styles.tag}><Text numberOfLines={1} style={styles.tagText}>{product.tag}</Text></View>}
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`${saved ? 'Remove' : 'Save'} ${product.name} bookmark`} onPress={() => toggleBookmark(product.id)} style={styles.bookmark}>
        {saved ? <BookmarkCheck size={17} color={colors.primary} fill={colors.accent} /> : <Bookmark size={17} color={colors.primary} />}
      </Pressable>
    </View>
    <View style={styles.details}>
      <Pressable accessibilityRole="button" accessibilityLabel={`View ${product.name} details`} onPress={onPress} style={({ pressed }) => [styles.detailsAction, pressed && styles.pressed]}>
        <View style={styles.titleRow}><Text numberOfLines={1} style={styles.name}>{product.name}</Text><ArrowUpRight size={15} color={colors.muted} /></View>
        <Text numberOfLines={1} style={styles.sku}>SKU {product.sku || 'N/A'}</Text>
        <View style={styles.metaRow}>
          <Text numberOfLines={1} style={styles.price}>{product.hasPrice !== false ? `₹${product.price}` : 'Price on request'}{product.hasPrice !== false ? <Text style={styles.per}> / sq. ft.</Text> : null}</Text>
          {!!product.size && <Text numberOfLines={1} style={styles.size}>{product.size.split(' x ')[0]} mm</Text>}
        </View>
        <Text numberOfLines={1} style={styles.finish}>{product.finish ? `${product.finish} finish` : 'Finish details unavailable'}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Add ${product.name} to cart`} disabled={adding} onPress={() => { void handleAdd() }} style={({ pressed }) => [styles.addButton, adding && styles.addButtonDisabled, pressed && !adding && styles.pressed]}>
        <ShoppingCart size={14} color={colors.card} />
        <Text style={styles.addButtonText}>{adding ? 'Adding...' : 'Add to cart'}</Text>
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
  tag: { position: 'absolute', top: 10, left: 10, backgroundColor: colors.card, paddingHorizontal: 9, paddingVertical: 5, borderRadius: radii.pill, maxWidth: '70%' },
  tagText: { color: colors.primary, fontSize: 10, fontWeight: '700' },
  bookmark: { position: 'absolute', top: 9, right: 9, width: 34, height: 34, borderRadius: radii.pill, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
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
  addButton: { minHeight: 36, borderRadius: radii.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 7 },
  addButtonDisabled: { opacity: 0.6 },
  addButtonText: { color: colors.card, fontSize: 12, fontWeight: '800' },
})
