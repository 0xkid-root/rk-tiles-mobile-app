import { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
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

function Block({ style, pulse }: { style: any; pulse: Animated.Value }) {
  return <Animated.View style={[styles.block, style, { opacity: pulse }]} />
}

export function ProductSkeleton() {
  const pulse = usePulse()
  return <View accessibilityLabel="Loading products" style={styles.card}>
    <Block pulse={pulse} style={styles.image} />
    <View style={styles.body}>
      <Block pulse={pulse} style={styles.lineWide} />
      <Block pulse={pulse} style={styles.lineShort} />
      <Block pulse={pulse} style={styles.linePrice} />
      <Block pulse={pulse} style={styles.lineMeta} />
      <Block pulse={pulse} style={styles.button} />
    </View>
  </View>
}

export function CategorySkeleton() {
  const pulse = usePulse()
  return <View accessibilityLabel="Loading categories" style={styles.categoryCard}>
    <Animated.View style={[styles.categoryImage, { opacity: pulse }]} />
  </View>
}

const styles = StyleSheet.create({
  card: { minWidth: 0, overflow: 'hidden', borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  block: { backgroundColor: colors.border, borderRadius: radii.pill },
  image: { height: 158, borderRadius: 0 },
  body: { padding: 12, gap: 8 },
  lineWide: { height: 12, width: '78%' },
  lineShort: { height: 9, width: '48%' },
  linePrice: { height: 12, width: '62%', marginTop: 4 },
  lineMeta: { height: 9, width: '40%' },
  button: { height: 36, width: '100%', borderRadius: radii.md, marginTop: 4 },
  categoryCard: { minWidth: 0, overflow: 'hidden', borderRadius: radii.lg, backgroundColor: colors.border, borderWidth: 1, borderColor: colors.border },
  categoryImage: { height: 150, backgroundColor: '#D8DFE8' },
})
