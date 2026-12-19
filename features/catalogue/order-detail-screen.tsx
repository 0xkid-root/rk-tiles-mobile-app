import { useCallback, useEffect, useState } from 'react'
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ArrowLeft, Package, RefreshCw, XCircle } from 'lucide-react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { EmptyState, ErrorState } from '@/components/ui/feedback'
import { colors, radii } from '@/constants/theme'
import { useAuth } from '@/features/auth/auth-context'
import { cancelOrder, formatMoney, formatOrderDate, getOrderById, statusLabel, type Order } from '@/features/catalogue/orders-api'

function statusTone(status: Order['status']) {
  switch (status) {
    case 'CONFIRMED': return { bg: '#EEF4FF', border: '#D7E5FF', text: colors.secondary }
    case 'PROCESSING': return { bg: '#FFF8E8', border: '#F2E2B8', text: '#8A6200' }
    case 'DISPATCHED': return { bg: '#F2F7FF', border: '#D8E6FA', text: colors.primary }
    case 'COMPLETED': return { bg: '#ECF8F0', border: '#CFE8D7', text: '#1E7A45' }
    case 'CANCELLED': return { bg: '#FFF3F3', border: '#F2DADA', text: colors.error }
    default: return { bg: colors.background, border: colors.border, text: colors.muted }
  }
}

export function OrderDetailScreen() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const orderId = typeof id === 'string' ? id : ''
  const { session } = useAuth()
  const token = session?.token
  const insets = useSafeAreaInsets()
  const tabBarHeight = 62 + Math.max(insets.bottom, 8)

  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState<string | null>(null)

  const load = useCallback(async (mode: 'initial' | 'refresh' = 'initial') => {
    if (!token || !orderId) return
    if (mode === 'refresh') setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const result = await getOrderById(token, orderId)
      setOrder(result)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load this order.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [orderId, token])

  useEffect(() => { void load() }, [load])

  async function handleCancel() {
    if (!token || !orderId || cancelling) return
    setCancelling(true)
    setCancelError(null)
    try {
      const updated = await cancelOrder(token, orderId, cancelReason)
      setOrder(updated)
      setCancelOpen(false)
      setCancelReason('')
      Alert.alert('Order cancelled', `Order ${updated.orderNumber || ''} has been cancelled.`.trim())
    } catch (e) {
      setCancelError(e instanceof Error ? e.message : 'Unable to cancel this order.')
    } finally {
      setCancelling(false)
    }
  }

  const tone = order ? statusTone(order.status) : null
  const canCancel = order?.status === 'CONFIRMED'

  return <SafeAreaView edges={['top']} style={styles.screen}>
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + 20 }]} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <ArrowLeft size={18} color={colors.primary} />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>ORDER DETAILS</Text>
          <Text numberOfLines={1} style={styles.title}>{order?.orderNumber || (loading ? 'Loading…' : 'Order')}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Refresh order" onPress={() => { void load('refresh') }} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
          <RefreshCw size={16} color={colors.primary} />
        </Pressable>
      </View>

      {loading && !order ? (
        <View style={styles.skeletonWrap}>
          <View style={styles.skeletonCardLarge} />
          <View style={styles.skeletonCard} />
          <View style={styles.skeletonCard} />
        </View>
      ) : error && !order ? (
        <View style={styles.stateWrap}>
          <ErrorState title="Order unavailable" message={error} />
          <Pressable accessibilityRole="button" onPress={() => { void load() }} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}><Text style={styles.primaryButtonText}>Try again</Text></Pressable>
        </View>
      ) : !order ? (
        <View style={styles.stateWrap}><EmptyState title="Order not found" message="This order could not be loaded." /></View>
      ) : (
        <>
          {error ? <View style={styles.inlineError}><Text style={styles.inlineErrorText}>{error}</Text></View> : null}

          <View style={styles.card}>
            <View style={styles.statusRow}>
              <View style={[styles.statusPill, { backgroundColor: tone!.bg, borderColor: tone!.border }]}>
                <Text style={[styles.statusText, { color: tone!.text }]}>{statusLabel(order.status)}</Text>
              </View>
              <Text style={styles.orderDate}>{formatOrderDate(order.orderDate || order.createdAt)}</Text>
            </View>
            <View style={styles.infoGrid}>
              <Info label="Order number" value={order.orderNumber || 'Not available'} />
              <Info label="Total quantity" value={String(order.totalQuantity)} />
              <Info label="Total amount" value={formatMoney(order.totalAmount)} />
              <Info label="Items" value={`${order.items.length} ${order.items.length === 1 ? 'product' : 'products'}`} />
            </View>
            {order.status === 'CANCELLED' ? (
              <View style={styles.cancelInfo}>
                <Text style={styles.cancelInfoTitle}>Cancellation details</Text>
                <Text style={styles.cancelInfoText}>Cancelled by: {order.cancelledByRole === 'admin' ? 'Admin' : order.cancelledByRole === 'dealer' ? 'Dealer' : 'Not available'}</Text>
                {order.cancelledAt ? <Text style={styles.cancelInfoText}>Cancelled at: {formatOrderDate(order.cancelledAt)}</Text> : null}
                {order.cancellationReason ? <Text style={styles.cancelInfoText}>Reason: {order.cancellationReason}</Text> : null}
              </View>
            ) : null}
          </View>

          <Text style={styles.sectionTitle}>Products</Text>
          <View style={styles.itemsCard}>
            {order.items.length === 0 ? (
              <Text style={styles.emptyItems}>No items found for this order.</Text>
            ) : order.items.map((item, index) => (
              <View key={item._id || `${item.productName}-${index}`} style={[styles.itemRow, index < order.items.length - 1 && styles.itemDivider]}>
                <View style={styles.itemTop}>
                  <View style={styles.itemCopy}>
                    <Text style={styles.itemName}>{item.productName}</Text>
                    <Text style={styles.itemSku}>SKU {item.sku || 'N/A'}</Text>
                  </View>
                  <Text style={styles.itemLineTotal}>{formatMoney(item.lineTotal)}</Text>
                </View>
                <View style={styles.itemMetaRow}>
                  <Text style={styles.itemMeta}>Qty: {item.quantity}</Text>
                  <Text style={styles.itemMeta}>Unit: {formatMoney(item.unitPrice)}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.totalCard}>
            <View style={styles.totalRow}><Text style={styles.totalLabel}>Total quantity</Text><Text style={styles.totalValue}>{order.totalQuantity}</Text></View>
            <View style={styles.totalRow}><Text style={styles.totalLabel}>Total amount</Text><Text style={styles.totalValueAccent}>{formatMoney(order.totalAmount)}</Text></View>
          </View>

          {canCancel ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Cancel this order" disabled={cancelling} onPress={() => { setCancelError(null); setCancelOpen(true) }} style={({ pressed }) => [styles.cancelButton, pressed && !cancelling && styles.pressed, cancelling && styles.disabled]}>
              <XCircle size={17} color={colors.error} />
              <Text style={styles.cancelButtonText}>{cancelling ? 'Cancelling…' : 'Cancel Order'}</Text>
            </Pressable>
          ) : (
            <View style={styles.noteCard}>
              <Package size={16} color={colors.muted} />
              <Text style={styles.noteText}>
                {order.status === 'CANCELLED'
                  ? 'This order has been cancelled.'
                  : 'Cancellation is available only while an order is confirmed. This order can no longer be cancelled from the app.'}
              </Text>
            </View>
          )}

          {refreshing ? <Text style={styles.refreshingText}>Refreshing order…</Text> : null}
        </>
      )}
    </ScrollView>

    <Modal visible={cancelOpen} transparent animationType="fade" onRequestClose={() => { if (!cancelling) setCancelOpen(false) }}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Cancel this order?</Text>
          <Text style={styles.modalMessage}>This will cancel the order and restore inventory on the server. This action cannot be undone.</Text>
          <Text style={styles.inputLabel}>Reason (optional)</Text>
          <TextInput
            value={cancelReason}
            onChangeText={setCancelReason}
            placeholder="Reason for cancellation"
            placeholderTextColor={colors.muted}
            style={styles.input}
            editable={!cancelling}
            maxLength={300}
            multiline
          />
          {cancelError ? <View style={styles.modalError}><Text style={styles.modalErrorText}>{cancelError}</Text></View> : null}
          <View style={styles.modalActions}>
            <Pressable accessibilityRole="button" disabled={cancelling} onPress={() => setCancelOpen(false)} style={({ pressed }) => [styles.modalSecondary, pressed && !cancelling && styles.pressed, cancelling && styles.disabled]}>
              <Text style={styles.modalSecondaryText}>Keep order</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={cancelling} onPress={() => { void handleCancel() }} style={({ pressed }) => [styles.modalDanger, pressed && !cancelling && styles.pressed, cancelling && styles.disabled]}>
              <Text style={styles.modalDangerText}>{cancelling ? 'Cancelling…' : 'Cancel order'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  </SafeAreaView>
}

function Info({ label, value }: { label: string; value: string }) {
  return <View style={styles.infoItem}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  backButton: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  headerCopy: { flex: 1, minWidth: 0 },
  eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.6 },
  title: { color: colors.primary, fontSize: 20, fontWeight: '800', marginTop: 4 },
  iconButton: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  card: { padding: 16, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  statusPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill, borderWidth: 1 },
  statusText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.2 },
  orderDate: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  infoGrid: { marginTop: 14, gap: 12 },
  infoItem: { gap: 4 },
  infoLabel: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  infoValue: { color: colors.text, fontSize: 14, fontWeight: '700', lineHeight: 20 },
  cancelInfo: { marginTop: 16, padding: 12, borderRadius: radii.md, backgroundColor: '#FFF8F8', borderWidth: 1, borderColor: '#F2DADA', gap: 4 },
  cancelInfoTitle: { color: colors.error, fontSize: 12, fontWeight: '800', marginBottom: 2 },
  cancelInfoText: { color: colors.text, fontSize: 12, lineHeight: 18 },
  sectionTitle: { color: colors.primary, fontSize: 16, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  itemsCard: { paddingHorizontal: 14, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  itemRow: { paddingVertical: 14, gap: 8 },
  itemDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  itemTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  itemCopy: { flex: 1, minWidth: 0 },
  itemName: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  itemSku: { color: colors.muted, fontSize: 11, marginTop: 4 },
  itemLineTotal: { color: colors.primary, fontSize: 14, fontWeight: '800' },
  itemMetaRow: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  itemMeta: { color: colors.secondary, fontSize: 12, fontWeight: '600' },
  emptyItems: { color: colors.muted, fontSize: 13, paddingVertical: 16 },
  totalCard: { marginTop: 14, padding: 16, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, gap: 10 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  totalLabel: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  totalValue: { color: colors.text, fontSize: 14, fontWeight: '800' },
  totalValueAccent: { color: colors.primary, fontSize: 18, fontWeight: '800' },
  cancelButton: { marginTop: 18, minHeight: 48, borderRadius: radii.md, borderWidth: 1, borderColor: '#F2DADA', backgroundColor: '#FFF8F8', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  cancelButtonText: { color: colors.error, fontSize: 13, fontWeight: '800' },
  noteCard: { marginTop: 18, padding: 14, borderRadius: radii.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  noteText: { flex: 1, color: colors.muted, fontSize: 12, lineHeight: 18 },
  refreshingText: { marginTop: 10, textAlign: 'center', color: colors.muted, fontSize: 12 },
  stateWrap: { paddingTop: 10, gap: 14 },
  primaryButton: { alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 18, borderRadius: radii.md, backgroundColor: colors.primary },
  primaryButtonText: { color: colors.card, fontSize: 12, fontWeight: '800' },
  inlineError: { marginBottom: 12, padding: 12, borderRadius: radii.md, backgroundColor: '#FFF4F4', borderWidth: 1, borderColor: '#F2DADA' },
  inlineErrorText: { color: colors.error, fontSize: 12, lineHeight: 18 },
  skeletonWrap: { gap: 12 },
  skeletonCardLarge: { height: 170, borderRadius: radii.lg, backgroundColor: '#E2E8F0' },
  skeletonCard: { height: 110, borderRadius: radii.lg, backgroundColor: '#E8EDF3' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: colors.card, borderRadius: radii.lg, padding: 20, borderWidth: 1, borderColor: colors.border },
  modalTitle: { color: colors.primary, fontSize: 20, fontWeight: '800' },
  modalMessage: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 8 },
  inputLabel: { color: colors.text, fontSize: 12, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  input: { minHeight: 84, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, fontSize: 13, textAlignVertical: 'top' },
  modalError: { marginTop: 12, padding: 10, borderRadius: radii.md, backgroundColor: '#FFF4F4', borderWidth: 1, borderColor: '#F2DADA' },
  modalErrorText: { color: colors.error, fontSize: 12, lineHeight: 18 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  modalSecondary: { flex: 1, minHeight: 46, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  modalSecondaryText: { color: colors.primary, fontSize: 13, fontWeight: '800' },
  modalDanger: { flex: 1, minHeight: 46, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.error },
  modalDangerText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
})
