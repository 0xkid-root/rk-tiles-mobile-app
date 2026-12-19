import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { useRouter } from "expo-router"
import { Minus, Plus, RefreshCw, ShoppingBag, Trash2 } from "lucide-react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { CartItemSkeleton } from "@/components/catalogue/skeletons"
import { EmptyState, ErrorState } from "@/components/ui/feedback"
import { colors, radii } from "@/constants/theme"
import { useAuth } from "@/features/auth/auth-context"
import { getCartLineProductId, useCatalogue } from "@/features/catalogue/catalogue-context"

function imageSource(images?: string[]) {
  const first = Array.isArray(images) ? images.find((image) => typeof image === "string" && image.trim().length > 0) : undefined
  return first ? { uri: first.trim() } : require("@/public/placeholder.jpg")
}

type CategorySummary = { key: string; name: string; count: number }

export function CartScreen() {
  const router = useRouter()
  const { session } = useAuth()
  const { cart, cartCount, cartLoading, cartError, cartMutatingId, refreshCart, updateCartQuantity, removeFromCart, clearCart } = useCatalogue()
  const insets = useSafeAreaInsets()
  const tabBarHeight = 62 + Math.max(insets.bottom, 8)
  const token = session?.token

  const lines = cart.items.map((item) => {
    const product = item.product && typeof item.product === "object" ? item.product : null
    const productId = getCartLineProductId(item)
    const categoryName = typeof product?.category?.name === "string" ? product.category.name.trim() : ""
    const categoryKey = typeof product?.category?._id === "string" && product.category._id.trim()
      ? product.category._id.trim()
      : typeof product?.category?.slug === "string" && product.category.slug.trim()
        ? product.category.slug.trim()
        : categoryName ? categoryName.toLowerCase() : ""
    return {
      productId,
      name: product?.name || "Product unavailable",
      sku: (product?.SKU || (product as any)?.sku || "N/A") as string,
      size: product?.size || "",
      finish: product?.finish || "",
      image: imageSource(product?.images),
      quantity: typeof item.quantity === "number" && item.quantity > 0 ? item.quantity : 1,
      hasPrice: typeof product?.price === "number" && Number.isFinite(product.price),
      price: typeof product?.price === "number" && Number.isFinite(product.price) ? product.price : null,
      categoryKey,
      categoryName,
    }
  })

  const categorySummary = (() => {
    const map = new Map<string, { name: string; productIds: Set<string> }>()
    for (const line of lines) {
      if (!line.categoryKey || !line.categoryName) continue
      const productKey = line.productId || `name:${line.name}`
      const existing = map.get(line.categoryKey)
      if (existing) existing.productIds.add(productKey)
      else map.set(line.categoryKey, { name: line.categoryName, productIds: new Set([productKey]) })
    }
    return Array.from(map.entries()).map(([key, value]): CategorySummary => ({ key, name: value.name, count: value.productIds.size }))
  })()

  const subtotal = lines.reduce((sum, line) => sum + (line.price ? line.price * line.quantity : 0), 0)
  const hasUnknownPrices = lines.some((line) => !line.hasPrice)
  const showSkeleton = cartLoading && cart.items.length === 0

  async function run(action: () => Promise<void>) {
    if (!token) return
    try { await action() } catch (error) { Alert.alert("Cart update failed", error instanceof Error ? error.message : "Unable to update your cart.") }
  }

  function confirmClear() {
    Alert.alert("Clear cart?", "This will remove all items from your cart.", [{ text: "Cancel", style: "cancel" }, { text: "Clear cart", style: "destructive", onPress: () => { void run(() => clearCart(token!)) } }])
  }

  return <SafeAreaView edges={["top"]} style={styles.screen}>
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + 16 }]} showsVerticalScrollIndicator={false}>
      <View style={styles.header}><View><Text style={styles.eyebrow}>DEALER CART</Text><Text style={styles.title}>My Cart</Text><Text style={styles.subtitle}>{showSkeleton ? "Loading your cart." : `${cartCount} ${cartCount === 1 ? "item" : "items"}`}</Text></View>{token && cart.items.length > 0 ? <Pressable accessibilityRole="button" accessibilityLabel="Clear cart" onPress={confirmClear} style={styles.clearButton}><Trash2 size={15} color={colors.error} /><Text style={styles.clearText}>Clear</Text></Pressable> : null}</View>

      {showSkeleton ? <View style={styles.list}>{[0, 1, 2].map((item) => <CartItemSkeleton key={item} />)}</View>
        : cartError && cart.items.length === 0 ? <ErrorState title="Cart unavailable" message={cartError} />
        : lines.length === 0 ? <View style={styles.emptyWrap}><EmptyState title="Your cart is empty" message="Add products from the catalogue to build your cart." /><Pressable accessibilityRole="button" onPress={() => router.push("/products")} style={styles.shopButton}><ShoppingBag size={16} color={colors.card} /><Text style={styles.shopButtonText}>Browse products</Text></Pressable></View>
        : <>
          {lines.length > 0 ? <View style={styles.summary}><View style={styles.summaryRow}><Text style={styles.summaryLabel}>Subtotal</Text><Text style={styles.summaryValue}>{hasUnknownPrices ? `₹${subtotal.toFixed(2)} +` : `₹${subtotal.toFixed(2)}`}</Text></View><Text style={styles.summaryNote}>{hasUnknownPrices ? "Items marked \"Price on request\" are not included in the subtotal." : "Subtotal is based on available product prices."}</Text></View> : null}

          {categorySummary.length > 0 ? <View style={styles.categorySection}>
            <View style={styles.categoryHeader}><Text style={styles.categoryTitle}>Category-wise Selection</Text><Text style={styles.categoryCaption}>{categorySummary.length} {categorySummary.length === 1 ? "category" : "categories"}</Text></View>
            <View style={styles.categoryList}>{categorySummary.map((item, index) => (
              <View key={item.key} style={[styles.categoryRow, index < categorySummary.length - 1 && styles.categoryRowDivider]}>
                <Text numberOfLines={1} style={styles.categoryName}>{item.name}</Text>
                <View style={styles.categoryCountPill}><Text style={styles.categoryCount}>{item.count} {item.count === 1 ? "product" : "products"}</Text></View>
              </View>
            ))}</View>
          </View> : null}

          <View style={styles.list}>{lines.map((line) => {
            const busy = !line.productId || cartMutatingId === `update:${line.productId}` || cartMutatingId === `remove:${line.productId}` || cartMutatingId === "clear"
            return <View key={line.productId ?? line.name} style={styles.card}>
              <Image source={line.image} style={styles.image} resizeMode="cover" />
              <View style={styles.cardBody}>
                <View style={styles.cardTop}><View style={styles.cardCopy}><Text numberOfLines={1} style={styles.name}>{line.name}</Text><Text numberOfLines={1} style={styles.meta}>SKU {line.sku}{line.size ? ` • ${line.size}` : ""}</Text>{line.finish ? <Text numberOfLines={1} style={styles.finish}>{line.finish}</Text> : null}</View><Pressable accessibilityRole="button" accessibilityLabel={`Remove ${line.name}`} disabled={busy} onPress={() => { if (token && line.productId) { const productId = line.productId; void run(() => removeFromCart(token, productId)) } }} style={({ pressed }) => [styles.removeButton, pressed && !busy && styles.pressed, busy && styles.disabled]}><Trash2 size={16} color={colors.muted} /></Pressable></View>
                <View style={styles.cardBottom}><View style={styles.stepper}><Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${line.name} quantity`} disabled={busy || line.quantity <= 1} onPress={() => { if (token && line.productId) { const productId = line.productId; void run(() => updateCartQuantity(token, productId, line.quantity - 1)) } }} style={({ pressed }) => [styles.stepButton, (busy || line.quantity <= 1) && styles.disabled, pressed && !busy && line.quantity > 1 && styles.pressed]}><Minus size={14} color={colors.primary} /></Pressable><Text style={styles.qty}>{line.quantity}</Text><Pressable accessibilityRole="button" accessibilityLabel={`Increase ${line.name} quantity`} disabled={busy} onPress={() => { if (token && line.productId) { const productId = line.productId; void run(() => updateCartQuantity(token, productId, line.quantity + 1)) } }} style={({ pressed }) => [styles.stepButton, busy && styles.disabled, pressed && !busy && styles.pressed]}><Plus size={14} color={colors.primary} /></Pressable></View><Text style={styles.price}>{line.hasPrice ? `₹${(line.price! * line.quantity).toFixed(2)}` : "Price on request"}</Text></View>
              </View>
            </View>
          })}</View>
        </>}

      {cartError && cart.items.length > 0 ? <View style={styles.inlineError}><Text style={styles.inlineErrorText}>{cartError}</Text></View> : null}

      {token ? <Pressable accessibilityRole="button" accessibilityLabel="Refresh cart" onPress={() => { void run(() => refreshCart(token)) }} style={({ pressed }) => [styles.refreshButton, pressed && styles.pressed]}><RefreshCw size={15} color={colors.primary} /><Text style={styles.refreshText}>{cartLoading ? "Refreshing." : "Refresh cart"}</Text></Pressable> : null}
    </ScrollView>
  </SafeAreaView>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 18 },
  eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: "800", letterSpacing: 1.6 },
  title: { color: colors.primary, fontSize: 28, fontWeight: "800", marginTop: 6 },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: 4 },
  clearButton: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: radii.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  clearText: { color: colors.error, fontSize: 11, fontWeight: "800" },
  list: { gap: 12 },
  card: { flexDirection: "row", gap: 12, padding: 12, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  image: { width: 92, height: 92, borderRadius: radii.md, backgroundColor: colors.background },
  cardBody: { flex: 1, minWidth: 0, justifyContent: "space-between", gap: 10 },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  cardCopy: { flex: 1, minWidth: 0 },
  name: { color: colors.primary, fontSize: 15, fontWeight: "700" },
  meta: { color: colors.muted, fontSize: 11, marginTop: 4 },
  finish: { color: colors.secondary, fontSize: 11, fontWeight: "600", marginTop: 3 },
  removeButton: { width: 32, height: 32, alignItems: "center", justifyContent: "center", borderRadius: radii.pill },
  cardBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 6, paddingVertical: 4, borderRadius: radii.md, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  stepButton: { width: 28, height: 28, alignItems: "center", justifyContent: "center", borderRadius: radii.sm, backgroundColor: colors.card },
  qty: { minWidth: 18, textAlign: "center", color: colors.primary, fontSize: 13, fontWeight: "800" },
  price: { color: colors.primary, fontSize: 14, fontWeight: "800" },
  summary: { marginBottom: 14, padding: 16, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  summaryLabel: { color: colors.primary, fontSize: 15, fontWeight: "800" },
  summaryValue: { color: colors.primary, fontSize: 18, fontWeight: "800" },
  summaryNote: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 8 },
  categorySection: { marginBottom: 14, padding: 16, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  categoryHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 10 },
  categoryTitle: { color: colors.primary, fontSize: 15, fontWeight: "800" },
  categoryCaption: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  categoryList: { gap: 0 },
  categoryRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingVertical: 10 },
  categoryRowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  categoryName: { flex: 1, color: colors.text, fontSize: 13, fontWeight: "600" },
  categoryCountPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.pill, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  categoryCount: { color: colors.secondary, fontSize: 11, fontWeight: "700" },
  refreshButton: { marginTop: 14, minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  refreshText: { color: colors.primary, fontSize: 12, fontWeight: "800" },
  inlineError: { marginTop: 14, padding: 12, borderRadius: radii.md, backgroundColor: "#FFF4F4", borderWidth: 1, borderColor: "#F2DADA" },
  inlineErrorText: { color: colors.error, fontSize: 12, lineHeight: 18 },
  emptyWrap: { gap: 16 },
  shopButton: { alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12, paddingHorizontal: 18, borderRadius: radii.md, backgroundColor: colors.primary },
  shopButtonText: { color: colors.card, fontSize: 12, fontWeight: "800" },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.45 },
})
