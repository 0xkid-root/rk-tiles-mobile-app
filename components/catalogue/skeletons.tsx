import { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native'
import { colors, radii } from '@/constants/theme'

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
  return <View accessibilityLabel="Loading cart items" style={styles.cartCard}>
    <SkeletonBlock pulse={pulse} radius={radii.md} style={styles.cartImage} />
    <View style={styles.cartBody}>
      <SkeletonBlock pulse={pulse} style={styles.lineWide} />
      <SkeletonBlock pulse={pulse} style={styles.lineShort} />
      <SkeletonBlock pulse={pulse} style={styles.linePrice} />
      <View style={styles.cartControls}><SkeletonBlock pulse={pulse} radius={radii.md} style={styles.cartStepper} /><SkeletonBlock pulse={pulse} style={styles.cartRemove} /></View>
    </View>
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
  block: { backgroundColor: '#D8DFE8' },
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
  cartCard: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  cartImage: { width: 92, height: 92 },
  cartBody: { flex: 1, gap: 8, justifyContent: 'center' },
  cartControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  cartStepper: { width: 96, height: 34 },
  cartRemove: { width: 56, height: 10 },
  profileWrap: { gap: 12 },
  profileEyebrow: { height: 10, width: '28%' as DimensionValue },
  profileTitle: { height: 28, width: '36%' as DimensionValue },
  profileHero: { height: 96, width: '100%' as DimensionValue, marginTop: 6 },
  profileContact: { height: 140, width: '100%' as DimensionValue },
  profileSectionLabel: { height: 10, width: '34%' as DimensionValue, marginTop: 8 },
  profileDetails: { height: 220, width: '100%' as DimensionValue },
})
