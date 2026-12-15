import { StyleSheet, View } from 'react-native'
import { colors, radii } from '@/constants/theme'

export function ProductSkeleton() {
  return <View accessibilityLabel="Loading products" style={styles.card}><View style={styles.image} /><View style={styles.lineWide} /><View style={styles.lineShort} /><View style={styles.linePrice} /></View>
}

const styles = StyleSheet.create({ card: { flex: 1, gap: 10, padding: 12, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }, image: { height: 152, borderRadius: radii.md, backgroundColor: colors.border }, lineWide: { height: 12, width: '78%', borderRadius: radii.pill, backgroundColor: colors.border }, lineShort: { height: 9, width: '48%', borderRadius: radii.pill, backgroundColor: colors.border }, linePrice: { height: 13, width: '58%', borderRadius: radii.pill, backgroundColor: colors.border, marginTop: 4 } })
