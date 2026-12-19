import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { useState } from "react"
import { useRouter } from "expo-router"
import { AlertTriangle, CheckCircle2, Minus, Plus, RefreshCw, ShoppingBag, Trash2, XCircle } from "lucide-react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { CartScreenSkeleton, useDelayedVisible } from "@/components/catalogue/skeletons"
import { EmptyState, ErrorState } from "@/components/ui/feedback"
import { colors, radii } from "@/constants/theme"
import { useAuth } from "@/features/auth/auth-context"
import { getCartLineProductId, useCatalogue } from "@/features/catalogue/catalogue-context"
import { getInsufficientStockItems, placeOrder, type InsufficientStockItem, type Order } from "@/features/catalogue/orders-api"
import { getStockInfo } from "@/features/catalogue/stock"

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

  const [confirmVisible, setConfirmVisible] = useState(false)
  const [placingOrder, setPlacingOrder] = useState(false)
  const [orderError, setOrderError] = useState<string | null>(null)
  const [stockIssues, setStockIssues] = useState<InsufficientStockItem[]>([])
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftQuantity, setDraftQuantity] = useState("")
  const [quantityInputError, setQuantityInputError] = useState<string | null>(null)
  const [quantitySaving, setQuantitySaving] = useState(false)

  const lines = cart.items.map((item) => {
    const product = item.product && typeof item.product === "object" ? item.product : null
    const productId = getCartLineProductId(item)
    const categoryName = typeof product?.category?.name === "string" ? product.category.name.trim() : ""
    const categoryKey = typeof product?.category?._id === "string" && product.category._id.trim()
      ? product.category._id.trim()
      : typeof product?.category?.slug === "string" && product.category.slug.trim()
        ? product.category.slug.trim()
        : categoryName ? categoryName.toLowerCase() : ""
    const stock = getStockInfo(product?.stockQuantity, (product as { lowStockThreshold?: unknown } | null)?.lowStockThreshold)
    const quantity = typeof item.quantity === "number" && item.quantity > 0 ? item.quantity : 1
    return {
      productId,
      name: product?.name || "Product unavailable",
      sku: (product?.SKU || (product as any)?.sku || "N/A") as string,
      size: product?.size || "",
      finish: product?.finish || "",
      image: imageSource(product?.images),
      quantity,
      hasPrice: typeof product?.price === "number" && Number.isFinite(product.price),
      price: typeof product?.price === "number" && Number.isFinite(product.price) ? product.price : null,
      categoryKey,
      categoryName,
      stock,
      exceedsStock: stock.quantity !== null && quantity > stock.quantity,
      atStockLimit: stock.quantity !== null && quantity >= stock.quantity,
      outOfStock: stock.isOutOfStock,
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
  const initialLoading = cartLoading && cart.items.length === 0
  const showSkeleton = useDelayedVisible(initialLoading, 180)
  const busyCart = Boolean(cartMutatingId) || placingOrder
  const hasStockConflicts = lines.some((line) => line.exceedsStock || line.outOfStock)

  async function run(action: () => Promise<void>) {
    if (!token) return
    try { await action() } catch (error) { Alert.alert("Cart update failed", error instanceof Error ? error.message : "Unable to update your cart.") }
  }

  function confirmClear() {
    Alert.alert("Clear cart?", "This will remove all items from your cart.", [{ text: "Cancel", style: "cancel" }, { text: "Clear cart", style: "destructive", onPress: () => { void run(() => clearCart(token!)) } }])
  }

  function openPlaceOrder() {
    if (!token || placingOrder || lines.length === 0) return
    setOrderError(null)
    setStockIssues([])
    if (hasStockConflicts) {
      setOrderError("Some cart items exceed the currently available stock. Please review the highlighted items before placing the order. Your cart has not been changed.")
      return
    }
    setConfirmVisible(true)
  }

  async function handlePlaceOrder() {
    if (!token || placingOrder) return
    setPlacingOrder(true)
    setOrderError(null)
    setStockIssues([])
    try {
      const order = await placeOrder(token)
      setConfirmVisible(false)
      setPlacedOrder(order)
      // Refresh cart from backend so cart count/UI reflects cleared cart.
      await refreshCart(token).catch(() => undefined)
    } catch (error) {
      const status = (error && typeof error === "object" && "status" in error) ? Number((error as { status?: unknown }).status) : 0
      const data = (error && typeof error === "object" && "data" in error) ? (error as { data?: unknown }).data : undefined
      if (status === 409) {
        const issues = getInsufficientStockItems(data)
        if (issues.length > 0) {
          setStockIssues(issues)
          setOrderError("Some items in your cart do not have enough stock available. Your cart was not changed.")
        } else {
          setOrderError(error instanceof Error ? error.message : "This order could not be placed right now. Your cart was not changed.")
        }
        await refreshCart(token).catch(() => undefined)
      } else if (status === 400) {
        setOrderError(error instanceof Error ? error.message : "Your cart could not be submitted. Please review your cart and try again.")
        await refreshCart(token).catch(() => undefined)
      } else if (status === 401) {
        setOrderError("Your session has expired. Please sign in again to place the order.")
      } else if (status === 403) {
        setOrderError(error instanceof Error ? error.message : "Your dealer account is not authorized to place orders.")
      } else {
        setOrderError(error instanceof Error ? error.message : "Unable to place the order. Please try again.")
      }
    } finally {
      setPlacingOrder(false)
    }
  }

  function closeSuccess() {
    const orderId = placedOrder?._id
    setPlacedOrder(null)
    if (orderId) router.push({ pathname: "/(catalogue)/order/[id]", params: { id: orderId } })
  }

  function handleIncrease(line: (typeof lines)[number]) {
    if (!token || !line.productId) return
    if (line.stock.quantity !== null && line.quantity >= line.stock.quantity) {
      Alert.alert("Stock limit reached", line.stock.quantity === 0 ? `${line.name} is currently out of stock.` : `Only ${line.stock.quantity} ${line.stock.quantity === 1 ? "Box is" : "Box are"} available for ${line.name}.`)
      return
    }
    const productId = line.productId
    void run(() => updateCartQuantity(token, productId, line.quantity + 1))
  }

  function startEditing(line: (typeof lines)[number]) {
    if (!line.productId || quantitySaving || busyCart) return
    setEditingId(line.productId)
    setDraftQuantity(String(line.quantity))
    setQuantityInputError(null)
  }

  function cancelEditing() {
    if (quantitySaving) return
    setEditingId(null)
    setDraftQuantity("")
    setQuantityInputError(null)
  }

  function updateDraftQuantity(value: string) {
    // Keep numeric input clean (digits only); API is called only after Save.
    setDraftQuantity(value.replace(/[^0-9]/g, ""))
    setQuantityInputError(null)
  }

  async function saveQuantity(line: (typeof lines)[number]) {
    if (!token || !line.productId || quantitySaving) return
    const raw = draftQuantity.trim()
    if (!/^[0-9]+$/.test(raw) || Number(raw) < 1 || !Number.isSafeInteger(Number(raw))) {
      setQuantityInputError("Enter a positive whole number (1 or more).")
      return
    }
    const nextQuantity = Number(raw)
    if (line.stock.quantity !== null && nextQuantity > line.stock.quantity) {
      setQuantityInputError(line.stock.quantity === 0
        ? `${line.name} is currently out of stock.`
        : `Only ${line.stock.quantity} ${line.stock.quantity === 1 ? "Box is" : "Box are"} available for ${line.name}. Reduce the quantity and try again.`)
      return
    }
    if (nextQuantity === line.quantity) {
      setEditingId(null)
      setQuantityInputError(null)
      return
    }

    setQuantitySaving(true)
    setQuantityInputError(null)
    try {
      await updateCartQuantity(token, line.productId, nextQuantity) // one request, only after Save
      setEditingId(null)
      setDraftQuantity("")
    } catch (error) {
      // updateCartQuantity keeps the last confirmed cart quantity on failure.
      setQuantityInputError(error instanceof Error ? error.message : "Unable to update quantity. Please try again.")
    } finally {
      setQuantitySaving(false)
    }
  }

  return <SafeAreaView edges={["top"]} style={styles.screen}>
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + 16 }]} showsVerticalScrollIndicator={false}>
      <View style={styles.header}><View><Text style={styles.eyebrow}>DEALER CART</Text><Text style={styles.title}>My Cart</Text><Text style={styles.subtitle}>{initialLoading ? "Loading your cart..." : `${cartCount} ${cartCount === 1 ? "item" : "items"}`}</Text></View>{token && cart.items.length > 0 ? <Pressable accessibilityRole="button" accessibilityLabel="Clear cart" onPress={confirmClear} style={styles.clearButton}><Trash2 size={15} color={colors.error} /><Text style={styles.clearText}>Clear</Text></Pressable> : null}</View>

      {initialLoading ? (showSkeleton ? <CartScreenSkeleton /> : <View style={styles.loadingSpacer} />)
        : cartError && cart.items.length === 0 ? <ErrorState title="Cart unavailable" message={cartError} />
        : lines.length === 0 ? <View style={styles.emptyWrap}><EmptyState title="Your cart is empty" message="Add products from the catalogue to build your cart." /><Pressable accessibilityRole="button" onPress={() => router.push("/products")} style={styles.shopButton}><ShoppingBag size={16} color={colors.card} /><Text style={styles.shopButtonText}>Browse products</Text></Pressable></View>
        : <>
          {lines.length > 0 ? <View style={styles.summary}><View style={styles.summaryRow}><Text style={styles.summaryLabel}>Subtotal</Text><Text style={styles.summaryValue}>{hasUnknownPrices ? `Rs. ${subtotal.toFixed(2)} +` : `Rs. ${subtotal.toFixed(2)}`}</Text></View><Text style={styles.summaryNote}>{hasUnknownPrices ? "Items marked \"Price on request\" are not included in the subtotal." : "Subtotal is based on available product prices."}</Text></View> : null}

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
            const busy = !line.productId || cartMutatingId === `update:${line.productId}` || cartMutatingId === `remove:${line.productId}` || cartMutatingId === "clear" || placingOrder
            const isEditing = editingId !== null && editingId === line.productId
            const showStockWarning = line.exceedsStock || line.outOfStock
            return <View key={line.productId ?? line.name} style={[styles.card, showStockWarning && styles.cardWarning]}>
              <Image source={line.image} style={styles.image} resizeMode="cover" />
              <View style={styles.cardBody}>
                <View style={styles.cardTop}><View style={styles.cardCopy}><Text numberOfLines={1} style={styles.name}>{line.name}</Text><Text numberOfLines={1} style={styles.meta}>SKU {line.sku}{line.size ? ` | ${line.size}` : ""}</Text>{line.finish ? <Text numberOfLines={1} style={styles.finish}>{line.finish}</Text> : null}</View><Pressable accessibilityRole="button" accessibilityLabel={`Remove ${line.name}`} disabled={busy} onPress={() => { if (token && line.productId) { const productId = line.productId; void run(() => removeFromCart(token, productId)) } }} style={({ pressed }) => [styles.removeButton, pressed && !busy && styles.pressed, busy && styles.disabled]}><Trash2 size={16} color={colors.muted} /></Pressable></View>

                <View style={styles.stockRow}>
                  <Text style={styles.stockLine}>{isEditing ? "Editing quantity" : "Requested"}: {line.quantity}</Text>
                  <Text style={[styles.stockLine, showStockWarning ? styles.stockLineDanger : styles.stockLineMuted]}>Available: {line.stock.quantity === null ? "Unavailable" : line.stock.quantity}</Text>
                </View>
                {showStockWarning ? (
                  <View style={styles.stockWarningBox}>
                    <AlertTriangle size={14} color={colors.error} />
                    <Text style={styles.stockWarningText}>
                      {line.outOfStock
                        ? "This product is currently out of stock. Please remove it or reduce quantity before placing the order."
                        : `Only ${line.stock.quantity} ${line.stock.quantity === 1 ? "Box is" : "Box are"} currently available. Please reduce your quantity.`}
                    </Text>
                  </View>
                ) : line.stock.isLowStock ? (
                  <Text style={styles.lowStockHint}>Low stock: only {line.stock.quantity} left.</Text>
                ) : null}

                {isEditing ? (
                  <View style={styles.quantityEditor}>
                    <View style={styles.quantityInputRow}>
                      <TextInput
                        accessibilityLabel={`Quantity for ${line.name}`}
                        style={styles.quantityInput}
                        value={draftQuantity}
                        onChangeText={updateDraftQuantity}
                        keyboardType="numeric"
                        inputMode="numeric"
                        returnKeyType="done"
                        editable={!quantitySaving}
                        selectTextOnFocus
                        maxLength={9}
                        onSubmitEditing={() => { if (!quantitySaving) void saveQuantity(line) }}
                      />
                      <Pressable accessibilityRole="button" accessibilityLabel={`Save ${line.name} quantity`} disabled={quantitySaving} onPress={() => { void saveQuantity(line) }} style={({ pressed }) => [styles.quantitySave, quantitySaving && styles.disabled, pressed && !quantitySaving && styles.pressed]}><Text style={styles.quantitySaveText}>{quantitySaving ? "Saving..." : "Save"}</Text></Pressable>
                      <Pressable accessibilityRole="button" accessibilityLabel="Cancel quantity edit" disabled={quantitySaving} onPress={cancelEditing} style={({ pressed }) => [styles.quantityCancel, quantitySaving && styles.disabled, pressed && !quantitySaving && styles.pressed]}><Text style={styles.quantityCancelText}>Cancel</Text></Pressable>
                    </View>
                    {quantityInputError ? <Text style={styles.quantityError}>{quantityInputError}</Text> : null}
                  </View>
                ) : (
                  <View style={styles.cardBottom}><View style={styles.stepper}><Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${line.name} quantity`} disabled={busy || line.quantity <= 1} onPress={() => { if (token && line.productId) { const productId = line.productId; void run(() => updateCartQuantity(token, productId, line.quantity - 1)) } }} style={({ pressed }) => [styles.stepButton, (busy || line.quantity <= 1) && styles.disabled, pressed && !busy && line.quantity > 1 && styles.pressed]}><Minus size={14} color={colors.primary} /></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Edit ${line.name} quantity`} disabled={busy || quantitySaving} onPress={() => startEditing(line)} style={({ pressed }) => [styles.qtyButton, busy && styles.disabled, pressed && !busy && styles.pressed]}><Text style={styles.qty}>{line.quantity}</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Increase ${line.name} quantity`} disabled={busy || line.atStockLimit} onPress={() => handleIncrease(line)} style={({ pressed }) => [styles.stepButton, (busy || line.atStockLimit) && styles.disabled, pressed && !busy && !line.atStockLimit && styles.pressed]}><Plus size={14} color={colors.primary} /></Pressable></View><Text style={styles.price}>{line.hasPrice ? `Rs. ${(line.price! * line.quantity).toFixed(2)}` : "Price on request"}</Text></View>
                )}
              </View>
            </View>
          })}</View>

          {orderError ? <View style={styles.orderErrorCard}>
            <View style={styles.orderErrorHeader}><XCircle size={18} color={colors.error} /><Text style={styles.orderErrorTitle}>Order could not be placed</Text></View>
            <Text style={styles.orderErrorText}>{orderError}</Text>
            {stockIssues.length > 0 ? <View style={styles.stockIssueList}>
              <Text style={styles.stockIssueHeading}>Affected products</Text>
              {stockIssues.map((issue, index) => (
                <View key={`${issue.productId ?? issue.productName}-${index}`} style={[styles.stockIssueRow, index < stockIssues.length - 1 && styles.stockIssueDivider]}>
                  <Text style={styles.stockIssueName}>{issue.productName}</Text>
                  <Text style={styles.stockIssueMeta}>Requested: {issue.requestedQuantity}   Available: {issue.availableQuantity}</Text>
                </View>
              ))}
              <Text style={styles.stockIssueNote}>Reduce the quantity or remove the affected product in your cart, then try again. Stock was not changed and your cart remains as it is.</Text>
            </View> : null}
          </View> : null}

          <Pressable accessibilityRole="button" accessibilityLabel="Place final order" disabled={busyCart || lines.length === 0} onPress={openPlaceOrder} style={({ pressed }) => [styles.placeOrderButton, (busyCart || lines.length === 0) && styles.disabled, pressed && !busyCart && lines.length > 0 && styles.pressed]}>
            <CheckCircle2 size={18} color={colors.card} />
            <Text style={styles.placeOrderButtonText}>{placingOrder ? "Placing order..." : "Place Final Order"}</Text>
          </Pressable>
          <Text style={styles.placeOrderHint}>You will review and confirm before the order is submitted. Stock is validated again by the server at order time.</Text>
        </>}

      {cartError && cart.items.length > 0 ? <View style={styles.inlineError}><Text style={styles.inlineErrorText}>{cartError}</Text></View> : null}

      {token ? <Pressable accessibilityRole="button" accessibilityLabel="Refresh cart" onPress={() => { void run(() => refreshCart(token)) }} style={({ pressed }) => [styles.refreshButton, pressed && styles.pressed]}><RefreshCw size={15} color={colors.primary} /><Text style={styles.refreshText}>{cartLoading ? "Refreshing." : "Refresh cart"}</Text></Pressable> : null}
    </ScrollView>

    <Modal visible={confirmVisible} transparent animationType="fade" onRequestClose={() => { if (!placingOrder) setConfirmVisible(false) }}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Place final order?</Text>
          <Text style={styles.modalMessage}>This will submit your current cart as a final order. Your cart contains {cartCount} {cartCount === 1 ? "item" : "items"}.</Text>
          <View style={styles.modalSummary}>
            <Text style={styles.modalSummaryText}>Total quantity: {cart.totalQuantity || cartCount}</Text>
            <Text style={styles.modalSummaryText}>Products: {cart.totalUniqueProducts || lines.length}</Text>
          </View>
          {orderError && stockIssues.length === 0 ? <View style={styles.modalError}><Text style={styles.modalErrorText}>{orderError}</Text></View> : null}
          <View style={styles.modalActions}>
            <Pressable accessibilityRole="button" disabled={placingOrder} onPress={() => setConfirmVisible(false)} style={({ pressed }) => [styles.modalSecondary, pressed && !placingOrder && styles.pressed, placingOrder && styles.disabled]}>
              <Text style={styles.modalSecondaryText}>Not now</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={placingOrder} onPress={() => { void handlePlaceOrder() }} style={({ pressed }) => [styles.modalPrimary, pressed && !placingOrder && styles.pressed, placingOrder && styles.disabled]}>
              <Text style={styles.modalPrimaryText}>{placingOrder ? "Placing..." : "Confirm order"}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>

    <Modal visible={!!placedOrder} transparent animationType="fade" onRequestClose={closeSuccess}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.successIconWrap}><CheckCircle2 size={28} color="#1E7A45" /></View>
          <Text style={styles.modalTitle}>Order placed successfully</Text>
          <Text style={styles.modalMessage}>Your order has been confirmed.</Text>
          <View style={styles.orderNumberBox}>
            <Text style={styles.orderNumberLabel}>Order number</Text>
            <Text style={styles.orderNumberValue}>{placedOrder?.orderNumber || "Unavailable"}</Text>
          </View>
          <View style={styles.modalActions}>
            <Pressable accessibilityRole="button" onPress={() => { setPlacedOrder(null); router.push("/orders") }} style={({ pressed }) => [styles.modalSecondary, pressed && styles.pressed]}>
              <Text style={styles.modalSecondaryText}>My Orders</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={closeSuccess} style={({ pressed }) => [styles.modalPrimary, pressed && styles.pressed]}>
              <Text style={styles.modalPrimaryText}>View order</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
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
  cardWarning: { borderColor: "#F2DADA", backgroundColor: "#FFFDFD" },
  image: { width: 92, height: 92, borderRadius: radii.md, backgroundColor: colors.background },
  cardBody: { flex: 1, minWidth: 0, justifyContent: "space-between", gap: 10 },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  cardCopy: { flex: 1, minWidth: 0 },
  name: { color: colors.primary, fontSize: 15, fontWeight: "700" },
  meta: { color: colors.muted, fontSize: 11, marginTop: 4 },
  finish: { color: colors.secondary, fontSize: 11, fontWeight: "600", marginTop: 3 },
  removeButton: { width: 32, height: 32, alignItems: "center", justifyContent: "center", borderRadius: radii.pill },
  stockRow: { flexDirection: "row", justifyContent: "space-between", gap: 10, flexWrap: "wrap" },
  stockLine: { fontSize: 11, fontWeight: "700", color: colors.text },
  stockLineMuted: { color: colors.muted },
  stockLineDanger: { color: colors.error },
  stockWarningBox: { flexDirection: "row", gap: 8, alignItems: "flex-start", padding: 10, borderRadius: radii.md, backgroundColor: "#FFF4F4", borderWidth: 1, borderColor: "#F2DADA" },
  stockWarningText: { flex: 1, color: colors.error, fontSize: 11, lineHeight: 16, fontWeight: "600" },
  lowStockHint: { color: "#8A6200", fontSize: 11, fontWeight: "700" },
  cardBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 6, paddingVertical: 4, borderRadius: radii.md, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  stepButton: { width: 28, height: 28, alignItems: "center", justifyContent: "center", borderRadius: radii.sm, backgroundColor: colors.card },
  qty: { minWidth: 18, textAlign: "center", color: colors.primary, fontSize: 13, fontWeight: "800" },
  qtyButton: { minWidth: 32, height: 28, alignItems: "center", justifyContent: "center", borderRadius: radii.sm },
  quantityEditor: { gap: 6, marginTop: 2 },
  quantityInputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  quantityInput: { flex: 1, minWidth: 60, minHeight: 38, paddingHorizontal: 10, borderRadius: radii.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background, color: colors.primary, fontSize: 14, fontWeight: "800" },
  quantitySave: { minHeight: 38, paddingHorizontal: 12, borderRadius: radii.sm, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  quantitySaveText: { color: colors.card, fontSize: 12, fontWeight: "800" },
  quantityCancel: { minHeight: 38, paddingHorizontal: 10, borderRadius: radii.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" },
  quantityCancelText: { color: colors.secondary, fontSize: 12, fontWeight: "800" },
  quantityError: { color: colors.error, fontSize: 11, lineHeight: 16, fontWeight: "700" },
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
  orderErrorCard: { marginTop: 14, padding: 14, borderRadius: radii.lg, backgroundColor: "#FFF8F8", borderWidth: 1, borderColor: "#F2DADA" },
  orderErrorHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  orderErrorTitle: { color: colors.error, fontSize: 14, fontWeight: "800" },
  orderErrorText: { color: colors.text, fontSize: 12, lineHeight: 18, marginTop: 8 },
  stockIssueList: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: "#F2DADA" },
  stockIssueHeading: { color: colors.primary, fontSize: 12, fontWeight: "800", marginBottom: 8 },
  stockIssueRow: { paddingVertical: 8 },
  stockIssueDivider: { borderBottomWidth: 1, borderBottomColor: "#F5E3E3" },
  stockIssueName: { color: colors.text, fontSize: 13, fontWeight: "700" },
  stockIssueMeta: { color: colors.muted, fontSize: 12, marginTop: 4 },
  stockIssueNote: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 10 },
  placeOrderButton: { marginTop: 16, minHeight: 52, borderRadius: radii.md, backgroundColor: colors.primary, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 16 },
  placeOrderButtonText: { color: colors.card, fontSize: 15, fontWeight: "800" },
  placeOrderHint: { marginTop: 10, color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
  refreshButton: { marginTop: 14, minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  refreshText: { color: colors.primary, fontSize: 12, fontWeight: "800" },
  inlineError: { marginTop: 14, padding: 12, borderRadius: radii.md, backgroundColor: "#FFF4F4", borderWidth: 1, borderColor: "#F2DADA" },
  inlineErrorText: { color: colors.error, fontSize: 12, lineHeight: 18 },
  emptyWrap: { gap: 16 },
  shopButton: { alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12, paddingHorizontal: 18, borderRadius: radii.md, backgroundColor: colors.primary },
  shopButtonText: { color: colors.card, fontSize: 12, fontWeight: "800" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(15, 23, 42, 0.45)", justifyContent: "center", padding: 20 },
  modalCard: { backgroundColor: colors.card, borderRadius: radii.lg, padding: 20, borderWidth: 1, borderColor: colors.border },
  modalTitle: { color: colors.primary, fontSize: 20, fontWeight: "800" },
  modalMessage: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 8 },
  modalSummary: { marginTop: 14, padding: 12, borderRadius: radii.md, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, gap: 4 },
  modalSummaryText: { color: colors.text, fontSize: 12, fontWeight: "700" },
  modalError: { marginTop: 12, padding: 10, borderRadius: radii.md, backgroundColor: "#FFF4F4", borderWidth: 1, borderColor: "#F2DADA" },
  modalErrorText: { color: colors.error, fontSize: 12, lineHeight: 18 },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 18 },
  modalSecondary: { flex: 1, minHeight: 46, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", backgroundColor: colors.card, paddingHorizontal: 10 },
  modalSecondaryText: { color: colors.primary, fontSize: 13, fontWeight: "800" },
  modalPrimary: { flex: 1, minHeight: 46, borderRadius: radii.md, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary, paddingHorizontal: 10 },
  modalPrimaryText: { color: colors.card, fontSize: 13, fontWeight: "800" },
  successIconWrap: { width: 52, height: 52, borderRadius: radii.pill, backgroundColor: "#ECF8F0", alignItems: "center", justifyContent: "center", marginBottom: 12 },
  orderNumberBox: { marginTop: 14, padding: 14, borderRadius: radii.md, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  orderNumberLabel: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  orderNumberValue: { color: colors.primary, fontSize: 18, fontWeight: "800", marginTop: 6 },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
  loadingSpacer: { height: 120 },
})
