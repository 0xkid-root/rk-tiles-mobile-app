import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Minus, Plus, RefreshCw, ShoppingBag, Trash2 } from 'lucide-react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState, ErrorState, LoadingIndicator } from '@/components/ui/feedback'
import { colors, radii } from '@/constants/theme'
import { useAuth } from '@/features/auth/auth-context'
import { getCartLineProductId, useCatalogue } from '@/features/catalogue/catalogue-context'

function imageSource(images?: string[]) {
  const first = Array.isArray(images) ? images.find((image) => typeof image === 'string' && image.trim().length > 0) : undefined
  return first ? { uri: first.trim() } : require('@/public/placeholder.jpg')
}

export function CartScreen() {
  const router = useRouter()
  const { session } = useAuth()
  const { cart, cartCount, cartLoading, cartError, cartMutatingId, refreshCart, updateCartQuantity, removeFromCart, clearCart } = useCatalogue()
  const token = session?.token

  const lines = cart.items.map((item) => {
    const product = item.product && typeof item.product === 'object' ? item.product : null
    const productId = getCartLineProductId(item)
    return product && productId ? { item, product, productId } : null
  }).filter((line): line is { item: (typeof cart.items)[number]; product: NonNullable<Extract<(typeof cart.items)[number]['product'], object>>; productId: string } => line !== null)

  const subtotal = lines.reduce((sum, line) => sum + (typeof line.product.price === 'number' ? line.product.price * line.item.quantity : 0), 0)
  const hasUnknownPrices = lines.some((line) => typeof line.product.price !== 'number')

  const run = async (action: () => Promise<void>) => {
    if (!token) return
    try { await action() } catch (error) { Alert.alert('Cart update failed', error instanceof Error ? error.message : 'Unable to update your cart.') }
  }

  const confirmClear = () => {
    if (!token || lines.length === 0) return
    Alert.alert('Clear cart?', 'This will remove all items from your cart.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear cart', style: 'destructive', onPress: () => { void run(() => clearCart(token)) } },
    ])
  }

  return <SafeAreaView edges={['top']} style={styles.screen}><ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <View style={styles.headerRow}><View style={styles.headerCopy}><Text style={styles.eyebrow}>DEALER CART</Text><Text style={styles.title}>Your cart</Text><Text style={styles.subtitle}>Review selected products. Quantities and totals come from your dealer cart.</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Refresh cart" onPress={() => token && void refreshCart(token)} style={styles.refresh}><RefreshCw size={17} color={colors.primary} /></Pressable></View>

    {cartLoading && lines.length === 0 ? <LoadingIndicator label="Loading cart..." /> : cartError && lines.length === 0 ? <View style={styles.stateBlock}><ErrorState title="Cart unavailable" message={cartError} /><Pressable accessibilityRole="button" onPress={() => token && void refreshCart(token)} style={styles.retry}><Text style={styles.retryText}>Try again</Text></Pressable></View> : lines.length ? <>
      {!!cartError && <View style={styles.inlineError}><Text style={styles.inlineErrorText}>{cartError}</Text></View>}
      <View style={styles.list}>{lines.map(({ item, product, productId }) => {
        const busy = cartMutatingId === `update:${productId}` || cartMutatingId === `remove:${productId}` || cartMutatingId === 'clear'
        return <View key={productId} style={styles.line}>
          <Image source={imageSource(product.images)} style={styles.image} resizeMode="cover" />
          <View style={styles.details}>
            <Text style={styles.name}>{product.name}</Text>
            {!!product.SKU && <Text style={styles.sku}>SKU {product.SKU}</Text>}
            <Text style={styles.meta}>{[product.size, product.finish].filter(Boolean).join(' • ') || 'Product details unavailable'}</Text>
            <Text style={styles.price}>{typeof product.price === 'number' ? `₹${product.price.toLocaleString('en-IN')} / sq. ft.` : 'Price unavailable'}</Text>
            <View style={styles.controls}>
              <View style={styles.quantity}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${product.name} quantity`} disabled={busy || item.quantity <= 1} onPress={() => void run(() => updateCartQuantity(token!, productId, item.quantity - 1))} style={[styles.qtyButton, (busy || item.quantity <= 1) && styles.disabled]}><Minus size={15} color={colors.primary} /></Pressable>
                <Text style={styles.qtyText}>{item.quantity}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`Increase ${product.name} quantity`} disabled={busy} onPress={() => void run(() => updateCartQuantity(token!, productId, item.quantity + 1))} style={[styles.qtyButton, busy && styles.disabled]}><Plus size={15} color={colors.primary} /></Pressable>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${product.name} from cart`} disabled={busy} onPress={() => void run(() => removeFromCart(token!, productId))} style={[styles.remove, busy && styles.disabled]}><Trash2 size={15} color={colors.muted} /><Text style={styles.removeText}>Remove</Text></Pressable>
            </View>
          </View>
        </View>
      })}</View>
      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>Cart summary</Text>
        <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Unique products</Text><Text style={styles.summaryValue}>{cart.totalUniqueProducts || lines.length}</Text></View>
        <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Total quantity</Text><Text style={styles.summaryValue}>{cartCount} {cartCount === 1 ? 'item' : 'items'}</Text></View>
        <View style={styles.divider} />
        <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Indicative subtotal</Text><Text style={styles.total}>{hasUnknownPrices ? 'Unavailable' : `₹${subtotal.toLocaleString('en-IN')}`}</Text></View>
        <Text style={styles.note}>Subtotal uses available product prices only. Final pricing and availability are confirmed by RK Tiles.</Text>
      </View>
      <Pressable accessibilityRole="button" disabled={cartMutatingId === 'clear'} onPress={confirmClear} style={[styles.clear, cartMutatingId === 'clear' && styles.disabled]}><Text style={styles.clearText}>{cartMutatingId === 'clear' ? 'Clearing cart...' : 'Clear cart'}</Text></Pressable>
    </> : <View style={styles.emptyWrap}><EmptyState title="Your cart is empty" message="Add products from the catalogue to build your dealer cart." /></View>}

    <Pressable accessibilityRole="button" onPress={() => router.push('/products')} style={styles.browse}><Text style={styles.browseText}>Continue browsing</Text></Pressable>
  </ScrollView></SafeAreaView>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 30 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 20 },
  headerCopy: { flex: 1 },
  eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.6 },
  title: { color: colors.primary, fontSize: 28, fontWeight: '800', marginTop: 6 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 6 },
  refresh: { width: 40, height: 40, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  list: { gap: 12 },
  line: { flexDirection: 'row', gap: 13, padding: 12, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  image: { width: 94, height: 112, borderRadius: radii.md, backgroundColor: colors.background },
  details: { flex: 1, justifyContent: 'center' },
  name: { color: colors.primary, fontSize: 16, fontWeight: '800' },
  sku: { color: colors.muted, fontSize: 11, marginTop: 3 },
  meta: { color: colors.text, fontSize: 11, marginTop: 6 },
  price: { color: colors.secondary, fontSize: 12, fontWeight: '700', marginTop: 6 },
  controls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, gap: 8 },
  quantity: { flexDirection: 'row', alignItems: 'center', gap: 13, borderWidth: 1, borderColor: colors.border, borderRadius: radii.pill, paddingHorizontal: 8, paddingVertical: 4 },
  qtyButton: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  qtyText: { color: colors.primary, fontSize: 13, fontWeight: '800', minWidth: 14, textAlign: 'center' },
  remove: { flexDirection: 'row', gap: 5, alignItems: 'center', padding: 4 },
  removeText: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  summary: { marginTop: 18, padding: 17, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  summaryTitle: { color: colors.primary, fontSize: 16, fontWeight: '800', marginBottom: 14 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5, gap: 12 },
  summaryLabel: { color: colors.muted, fontSize: 13 },
  summaryValue: { color: colors.text, fontSize: 13, fontWeight: '700' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 9 },
  total: { color: colors.primary, fontSize: 18, fontWeight: '900' },
  note: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 12 },
  clear: { marginTop: 14, minHeight: 44, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  clearText: { color: colors.error, fontSize: 13, fontWeight: '800' },
  browse: { marginTop: 16, minHeight: 48, borderRadius: radii.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  browseText: { color: colors.card, fontSize: 13, fontWeight: '800' },
  stateBlock: { paddingVertical: 10 },
  retry: { alignSelf: 'center', padding: 10 },
  retryText: { color: colors.secondary, fontSize: 14, fontWeight: '700' },
  inlineError: { padding: 12, borderRadius: radii.md, backgroundColor: '#FDECEC', borderWidth: 1, borderColor: '#F3CACA', marginBottom: 12 },
  inlineErrorText: { color: colors.error, fontSize: 12, lineHeight: 18 },
  emptyWrap: { borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, paddingVertical: 10 },
  disabled: { opacity: 0.45 },
})
