import { useEffect, useRef, useState } from 'react'
import { Animated, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native'
import { colors, radii } from '@/constants/theme'

export function useDelayedVisible(visible: boolean, delayMs = 180) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!visible) {
      setShown(false)
      return
    }
    const timer = setTimeout(() => setShown(true), delayMs)
    return () => clearTimeout(timer)
  }, [visible, delayMs])
  return shown
}

function usePulse() {
  const value = useRef(new Animated.Value(0.45)).current
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(value, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(value, { toValue: 0.45, duration: 700, useNativeDriver: true }),
    ]))
    loop.start()
    return () => loop.stop()
  }, [value])
  return value
}

export function SkeletonBlock({ style, pulse, radius = radii.pill }: { style?: StyleProp<ViewStyle>; pulse?: Animated.Value; radius?: number }) {
  const own = usePulse()
  const opacity = pulse ?? own
  return <Animated.View style={[styles.block, { opacity, borderRadius: radius }, style]} />
}

export function ProductSkeleton() {
  const pulse = usePulse()
  return <View accessibilityLabel="Loading products" style={styles.card}>
    <SkeletonBlock pulse={pulse} radius={0} style={styles.image} />
    <View style={styles.body}>
      <SkeletonBlock pulse={pulse} style={styles.lineWide} />
      <SkeletonBlock pulse={pulse} style={styles.lineShort} />
      <SkeletonBlock pulse={pulse} style={styles.linePrice} />
      <SkeletonBlock pulse={pulse} style={styles.lineMeta} />
      <SkeletonBlock pulse={pulse} radius={radii.md} style={styles.button} />
    </View>
  </View>
}

export function CategorySkeleton() {
  const pulse = usePulse()
  return <View accessibilityLabel="Loading categories" style={styles.categoryCard}>
    <SkeletonBlock pulse={pulse} radius={0} style={styles.categoryImage} />
  </View>
}

export function ProductDetailSkeleton() {
  const pulse = usePulse()
  return <View accessibilityLabel="Loading product details" style={styles.detailWrap}>
    <View style={styles.detailTop}><SkeletonBlock pulse={pulse} radius={radii.pill} style={styles.detailIcon} /><SkeletonBlock pulse={pulse} radius={radii.pill} style={styles.detailIcon} /></View>
    <SkeletonBlock pulse={pulse} radius={radii.lg} style={styles.detailImage} />
    <View style={styles.thumbRow}>{[0, 1, 2].map((item) => <SkeletonBlock key={item} pulse={pulse} radius={radii.md} style={styles.thumb} />)}</View>
    <SkeletonBlock pulse={pulse} style={styles.detailKicker} />
    <SkeletonBlock pulse={pulse} style={styles.detailTitle} />
    <SkeletonBlock pulse={pulse} style={styles.detailTitleShort} />
    <View style={styles.detailPriceRow}><SkeletonBlock pulse={pulse} style={styles.detailPrice} /><SkeletonBlock pulse={pulse} style={styles.detailMeta} /></View>
    <SkeletonBlock pulse={pulse} radius={radii.lg} style={styles.detailSpecs} />
    <SkeletonBlock pulse={pulse} style={styles.detailLine} />
    <SkeletonBlock pulse={pulse} style={styles.detailLine} />
    <SkeletonBlock pulse={pulse} style={styles.detailLineShort} />
    <SkeletonBlock pulse={pulse} radius={radii.md} style={styles.detailButton} />
  </View>
}

export function CartItemSkeleton() {
  const pulse = usePulse()
  return <View accessibilityLabel="Loading cart item" style={styles.cartCard}>
    <SkeletonBlock pulse={pulse} radius={radii.md} style={styles.cartImage} />
    <View style={styles.cartBody}>
      <View style={styles.cartTopRow}>
        <View style={styles.cartTitleBlock}>
          <SkeletonBlock pulse={pulse} style={styles.cartName} />
          <SkeletonBlock pulse={pulse} style={styles.cartSku} />
          <SkeletonBlock pulse={pulse} style={styles.cartFinish} />
        </View>
        <SkeletonBlock pulse={pulse} radius={radii.pill} style={styles.cartRemoveIcon} />
      </View>
      <View style={styles.cartStockRow}>
        <SkeletonBlock pulse={pulse} style={styles.cartStockLine} />
        <SkeletonBlock pulse={pulse} style={styles.cartStockLine} />
      </View>
      <View style={styles.cartControls}>
        <SkeletonBlock pulse={pulse} radius={radii.md} style={styles.cartStepper} />
        <View style={styles.cartPriceBlock}>
          <SkeletonBlock pulse={pulse} style={styles.cartUnitPrice} />
          <SkeletonBlock pulse={pulse} style={styles.cartSubtotal} />
        </View>
      </View>
    </View>
  </View>
}

export function CartScreenSkeleton() {
  const pulse = usePulse()
  return <View accessibilityLabel="Loading cart" style={styles.cartScreenWrap}>
    <View style={styles.cartSummaryCard}>
      <View style={styles.cartSummaryRow}>
        <SkeletonBlock pulse={pulse} style={styles.cartSummaryLabel} />
        <SkeletonBlock pulse={pulse} style={styles.cartSummaryValue} />
      </View>
      <SkeletonBlock pulse={pulse} style={styles.cartSummaryNote} />
      <View style={[styles.cartSummaryRow, styles.cartSummaryRowSpaced]}>
        <SkeletonBlock pulse={pulse} style={styles.cartSummaryMetaLabel} />
        <SkeletonBlock pulse={pulse} style={styles.cartSummaryMetaValue} />
      </View>
      <View style={styles.cartSummaryRow}>
        <SkeletonBlock pulse={pulse} style={styles.cartSummaryMetaLabel} />
        <SkeletonBlock pulse={pulse} style={styles.cartSummaryMetaValue} />
      </View>
    </View>

    <View style={styles.cartList}>
      {[0, 1, 2].map((item) => <CartItemSkeleton key={item} />)}
    </View>

    <SkeletonBlock pulse={pulse} radius={radii.md} style={styles.cartPlaceOrder} />
    <SkeletonBlock pulse={pulse} style={styles.cartHint} />
  </View>
}

export function OrderCardSkeleton() {
  const pulse = usePulse()
  return <View accessibilityLabel="Loading order" style={styles.orderCard}>
    <View style={styles.orderTop}>
      <View style={styles.orderTopCopy}>
        <SkeletonBlock pulse={pulse} style={styles.orderNumber} />
        <SkeletonBlock pulse={pulse} style={styles.orderDate} />
      </View>
      <SkeletonBlock pulse={pulse} radius={radii.pill} style={styles.orderStatusPill} />
    </View>

    <View style={styles.orderMetricsRow}>
      {[0, 1, 2].map((item) => (
        <View key={item} style={[styles.orderMetric, item === 2 && styles.orderMetricRight]}>
          <SkeletonBlock pulse={pulse} style={[styles.orderMetricLabel, item === 2 && styles.orderMetricLabelRight]} />
          <SkeletonBlock pulse={pulse} style={[styles.orderMetricValue, item === 2 && styles.orderMetricValueRight]} />
        </View>
      ))}
    </View>

    <View style={styles.orderFooter}>
      <SkeletonBlock pulse={pulse} style={styles.orderViewDetails} />
      <SkeletonBlock pulse={pulse} radius={radii.pill} style={styles.orderChevron} />
    </View>
  </View>
}

export function OrdersListSkeleton({ count = 3 }: { count?: number }) {
  return <View accessibilityLabel="Loading orders" style={styles.ordersList}>
    {Array.from({ length: count }).map((_, index) => <OrderCardSkeleton key={index} />)}
  </View>
}

export function ProfileSkeleton() {
  const pulse = usePulse()
  return <View accessibilityLabel="Loading profile" style={styles.profileWrap}>
    <SkeletonBlock pulse={pulse} style={styles.profileEyebrow} />
    <SkeletonBlock pulse={pulse} style={styles.profileTitle} />
    <SkeletonBlock pulse={pulse} radius={radii.lg} style={styles.profileHero} />
    <SkeletonBlock pulse={pulse} radius={radii.lg} style={styles.profileContact} />
    <SkeletonBlock pulse={pulse} style={styles.profileSectionLabel} />
    <SkeletonBlock pulse={pulse} radius={radii.lg} style={styles.profileDetails} />
  </View>
}

const styles = StyleSheet.create({
  block: { backgroundColor: '#DCE4EE' },
  card: { minWidth: 0, overflow: 'hidden', borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  image: { height: 158 },
  body: { padding: 12, gap: 8 },
  lineWide: { height: 12, width: '78%' as DimensionValue },
  lineShort: { height: 9, width: '48%' as DimensionValue },
  linePrice: { height: 12, width: '62%' as DimensionValue, marginTop: 4 },
  lineMeta: { height: 9, width: '40%' as DimensionValue },
  button: { height: 36, width: '100%' as DimensionValue, marginTop: 4 },
  categoryCard: { minWidth: 0, overflow: 'hidden', borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  categoryImage: { height: 150, backgroundColor: '#D8DFE8' },
  detailWrap: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24, gap: 12 },
  detailTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailIcon: { width: 40, height: 40 },
  detailImage: { height: 320, width: '100%' as DimensionValue },
  thumbRow: { flexDirection: 'row', gap: 10 },
  thumb: { width: 72, height: 72 },
  detailKicker: { height: 10, width: '28%' as DimensionValue, marginTop: 6 },
  detailTitle: { height: 24, width: '72%' as DimensionValue },
  detailTitleShort: { height: 24, width: '46%' as DimensionValue },
  detailPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailPrice: { height: 18, width: '38%' as DimensionValue },
  detailMeta: { height: 12, width: '22%' as DimensionValue },
  detailSpecs: { height: 92, width: '100%' as DimensionValue },
  detailLine: { height: 10, width: '100%' as DimensionValue },
  detailLineShort: { height: 10, width: '68%' as DimensionValue },
  detailButton: { height: 50, width: '100%' as DimensionValue, marginTop: 8 },

  cartScreenWrap: { gap: 14 },
  cartSummaryCard: { padding: 16, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, gap: 10 },
  cartSummaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  cartSummaryRowSpaced: { marginTop: 6 },
  cartSummaryLabel: { height: 14, width: '28%' as DimensionValue },
  cartSummaryValue: { height: 18, width: '34%' as DimensionValue },
  cartSummaryNote: { height: 10, width: '72%' as DimensionValue },
  cartSummaryMetaLabel: { height: 10, width: '30%' as DimensionValue },
  cartSummaryMetaValue: { height: 10, width: '18%' as DimensionValue },
  cartList: { gap: 12 },
  cartCard: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  cartImage: { width: 92, height: 92 },
  cartBody: { flex: 1, gap: 10, justifyContent: 'space-between' },
  cartTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  cartTitleBlock: { flex: 1, gap: 6 },
  cartName: { height: 13, width: '78%' as DimensionValue },
  cartSku: { height: 9, width: '58%' as DimensionValue },
  cartFinish: { height: 9, width: '38%' as DimensionValue },
  cartRemoveIcon: { width: 28, height: 28 },
  cartStockRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  cartStockLine: { height: 9, width: '34%' as DimensionValue },
  cartControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  cartStepper: { width: 104, height: 36 },
  cartPriceBlock: { alignItems: 'flex-end', gap: 6 },
  cartUnitPrice: { height: 9, width: 62 },
  cartSubtotal: { height: 13, width: 74 },
  cartPlaceOrder: { height: 52, width: '100%' as DimensionValue, marginTop: 2 },
  cartHint: { height: 10, width: '68%' as DimensionValue, alignSelf: 'center' },

  ordersList: { paddingHorizontal: 20, gap: 12 },
  orderCard: { padding: 16, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  orderTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  orderTopCopy: { flex: 1, gap: 8 },
  orderNumber: { height: 14, width: '62%' as DimensionValue },
  orderDate: { height: 10, width: '48%' as DimensionValue },
  orderStatusPill: { width: 78, height: 28 },
  orderMetricsRow: { flexDirection: 'row', gap: 12, marginTop: 18 },
  orderMetric: { flex: 1, gap: 8 },
  orderMetricRight: { alignItems: 'flex-end' },
  orderMetricLabel: { height: 9, width: '56%' as DimensionValue },
  orderMetricLabelRight: { width: '52%' as DimensionValue },
  orderMetricValue: { height: 13, width: '72%' as DimensionValue },
  orderMetricValueRight: { width: '78%' as DimensionValue },
  orderFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  orderViewDetails: { height: 10, width: 84 },
  orderChevron: { width: 16, height: 16 },

  profileWrap: { gap: 12 },
  profileEyebrow: { height: 10, width: '28%' as DimensionValue },
  profileTitle: { height: 28, width: '36%' as DimensionValue },
  profileHero: { height: 96, width: '100%' as DimensionValue, marginTop: 6 },
  profileContact: { height: 140, width: '100%' as DimensionValue },
  profileSectionLabel: { height: 10, width: '34%' as DimensionValue, marginTop: 8 },
  profileDetails: { height: 220, width: '100%' as DimensionValue },
})
