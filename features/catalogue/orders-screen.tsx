import { useCallback, useState } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { ChevronRight, Package, RefreshCw } from 'lucide-react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { EmptyState, ErrorState } from '@/components/ui/feedback'
import { colors, radii } from '@/constants/theme'
import { useAuth } from '@/features/auth/auth-context'
import { formatMoney, formatOrderDate, getMyOrders, statusLabel, type Order, type OrdersPagination } from '@/features/catalogue/orders-api'

const PAGE_LIMIT = 10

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

export function OrdersScreen() {
  const router = useRouter()
  const { session } = useAuth()
  const insets = useSafeAreaInsets()
  const tabBarHeight = 62 + Math.max(insets.bottom, 8)
  const token = session?.token

  const [orders, setOrders] = useState<Order[]>([])
  const [pagination, setPagination] = useState<OrdersPagination>({ page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (nextPage: number, mode: 'initial' | 'refresh' = 'initial') => {
    if (!token) return
    if (mode === 'refresh') setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const result = await getMyOrders(token, { page: nextPage, limit: PAGE_LIMIT })
      setOrders(result.orders)
      setPagination(result.pagination)
      setPage(result.pagination.page)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load orders.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [token])

  useFocusEffect(useCallback(() => { void load(1) }, [load]))

  const canPrev = page > 1
  const canNext = page < pagination.totalPages

  return <SafeAreaView edges={['top']} style={styles.screen}>
    <View style={styles.header}>
      <View style={styles.headerCopy}>
        <Text style={styles.eyebrow}>DEALER ORDERS</Text>
        <Text style={styles.title}>My Orders</Text>
        <Text style={styles.subtitle}>{loading && orders.length === 0 ? 'Loading your orders.' : `${pagination.total} ${pagination.total === 1 ? 'order' : 'orders'}`}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh orders" onPress={() => { void load(page, 'refresh') }} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
        <RefreshCw size={16} color={colors.primary} />
      </Pressable>
    </View>

    {loading && orders.length === 0 ? (
      <View style={styles.skeletonList}>
        {[0, 1, 2, 3].map((i) => <View key={i} style={styles.skeletonCard}><View style={styles.skeletonLineWide} /><View style={styles.skeletonLineMid} /><View style={styles.skeletonLineShort} /></View>)}
      </View>
    ) : error && orders.length === 0 ? (
      <View style={styles.stateWrap}>
        <ErrorState title="Orders unavailable" message={error} />
        <Pressable accessibilityRole="button" onPress={() => { void load(1) }} style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}><Text style={styles.retryButtonText}>Try again</Text></Pressable>
      </View>
    ) : orders.length === 0 ? (
      <View style={styles.stateWrap}>
        <EmptyState title="No orders yet" message="Orders you place from your cart will appear here." />
        <Pressable accessibilityRole="button" onPress={() => router.push('/cart')} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}><Package size={16} color={colors.card} /><Text style={styles.primaryButtonText}>Go to cart</Text></Pressable>
      </View>
    ) : (
      <FlatList
        data={orders}
        keyExtractor={(item) => item._id}
        contentContainerStyle={[styles.listContent, { paddingBottom: tabBarHeight + 16 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { void load(page, 'refresh') }} tintColor={colors.primary} colors={[colors.primary]} />}
        renderItem={({ item }) => {
          const tone = statusTone(item.status)
          return <Pressable accessibilityRole="button" accessibilityLabel={`Open order ${item.orderNumber}`} onPress={() => router.push({ pathname: '/(catalogue)/order/[id]', params: { id: item._id } })} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
            <View style={styles.cardTop}>
              <View style={styles.cardTopCopy}>
                <Text numberOfLines={1} style={styles.orderNumber}>{item.orderNumber || 'Order'}</Text>
                <Text style={styles.orderDate}>{formatOrderDate(item.orderDate || item.createdAt)}</Text>
              </View>
              <View style={[styles.statusPill, { backgroundColor: tone.bg, borderColor: tone.border }]}>
                <Text style={[styles.statusText, { color: tone.text }]}>{statusLabel(item.status)}</Text>
              </View>
            </View>
            <View style={styles.metricsRow}>
              <Metric label="Items" value={String(item.totalQuantity)} />
              <Metric label="Products" value={String(item.items.length)} />
              <Metric label="Total" value={formatMoney(item.totalAmount)} align="right" />
            </View>
            <View style={styles.cardFooter}>
              <Text style={styles.viewDetails}>View details</Text>
              <ChevronRight size={16} color={colors.secondary} />
            </View>
          </Pressable>
        }}
        ListFooterComponent={pagination.totalPages > 1 ? (
          <View style={styles.pagination}>
            <Pressable accessibilityRole="button" disabled={!canPrev || loading} onPress={() => { void load(page - 1) }} style={({ pressed }) => [styles.pageButton, (!canPrev || loading) && styles.disabled, pressed && canPrev && styles.pressed]}><Text style={styles.pageButtonText}>Previous</Text></Pressable>
            <Text style={styles.pageInfo}>Page {pagination.page} of {pagination.totalPages}</Text>
            <Pressable accessibilityRole="button" disabled={!canNext || loading} onPress={() => { void load(page + 1) }} style={({ pressed }) => [styles.pageButton, (!canNext || loading) && styles.disabled, pressed && canNext && styles.pressed]}><Text style={styles.pageButtonText}>Next</Text></Pressable>
          </View>
        ) : undefined}
        ListHeaderComponent={error && orders.length > 0 ? <View style={styles.inlineError}><Text style={styles.inlineErrorText}>{error}</Text></View> : undefined}
      />
    )}
  </SafeAreaView>
}

function Metric({ label, value, align = 'left' }: { label: string; value: string; align?: 'left' | 'right' }) {
  return <View style={[styles.metric, align === 'right' && styles.metricRight]}>
    <Text style={[styles.metricLabel, align === 'right' && styles.metricTextRight]}>{label}</Text>
    <Text numberOfLines={1} style={[styles.metricValue, align === 'right' && styles.metricTextRight]}>{value}</Text>
  </View>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 14 },
  headerCopy: { flex: 1 },
  eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.6 },
  title: { color: colors.primary, fontSize: 28, fontWeight: '800', marginTop: 6 },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: 4 },
  iconButton: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  listContent: { paddingHorizontal: 20, paddingBottom: 24, gap: 12 },
  card: { padding: 16, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  cardTopCopy: { flex: 1, minWidth: 0 },
  orderNumber: { color: colors.primary, fontSize: 15, fontWeight: '800' },
  orderDate: { color: colors.muted, fontSize: 12, marginTop: 4 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill, borderWidth: 1 },
  statusText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.2 },
  metricsRow: { flexDirection: 'row', gap: 12, marginTop: 16 },
  metric: { flex: 1, minWidth: 0 },
  metricRight: { alignItems: 'flex-end' },
  metricLabel: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  metricValue: { color: colors.text, fontSize: 14, fontWeight: '800', marginTop: 4 },
  metricTextRight: { textAlign: 'right' },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  viewDetails: { color: colors.secondary, fontSize: 12, fontWeight: '800' },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 6, paddingVertical: 8 },
  pageButton: { minHeight: 40, paddingHorizontal: 14, borderRadius: radii.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  pageButtonText: { color: colors.primary, fontSize: 12, fontWeight: '800' },
  pageInfo: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  stateWrap: { paddingHorizontal: 20, paddingTop: 12, gap: 14 },
  retryButton: { alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 18, borderRadius: radii.md, backgroundColor: colors.primary },
  retryButtonText: { color: colors.card, fontSize: 12, fontWeight: '800' },
  primaryButton: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 18, borderRadius: radii.md, backgroundColor: colors.primary },
  primaryButtonText: { color: colors.card, fontSize: 12, fontWeight: '800' },
  inlineError: { marginBottom: 12, padding: 12, borderRadius: radii.md, backgroundColor: '#FFF4F4', borderWidth: 1, borderColor: '#F2DADA' },
  inlineErrorText: { color: colors.error, fontSize: 12, lineHeight: 18 },
  skeletonList: { paddingHorizontal: 20, gap: 12 },
  skeletonCard: { padding: 16, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, gap: 10 },
  skeletonLineWide: { height: 14, width: '58%', borderRadius: radii.pill, backgroundColor: '#D8DFE8' },
  skeletonLineMid: { height: 10, width: '42%', borderRadius: radii.pill, backgroundColor: '#E2E8F0' },
  skeletonLineShort: { height: 10, width: '74%', borderRadius: radii.pill, backgroundColor: '#E2E8F0', marginTop: 8 },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.45 },
})

