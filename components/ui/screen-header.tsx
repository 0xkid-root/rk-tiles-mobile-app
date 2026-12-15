import { StyleSheet, Text, View } from 'react-native'
import { Layers3 } from 'lucide-react-native'
import { colors, radii } from '@/constants/theme'

export function ScreenHeader() {
  return <View style={styles.wrap}>
    <View style={styles.mark}><Layers3 size={26} color={colors.accent} strokeWidth={2.2} /></View>
    <View><Text style={styles.name}>RK TILES</Text><Text style={styles.caption}>DEALER COLLECTION</Text></View>
  </View>
}

const styles = StyleSheet.create({ wrap: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 30 }, mark: { width: 48, height: 48, borderRadius: radii.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, name: { color: colors.primary, fontSize: 18, fontWeight: '800', letterSpacing: 1.3 }, caption: { color: colors.muted, fontSize: 10, fontWeight: '700', letterSpacing: 1.5, marginTop: 3 } })
