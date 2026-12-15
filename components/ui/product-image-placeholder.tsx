import { ImageBackground, StyleSheet, Text, View } from 'react-native'
import { Image as ImageIcon } from 'lucide-react-native'
import { colors, radii } from '@/constants/theme'

export function ProductImagePlaceholder({ label = 'Tile preview' }: { label?: string }) {
  return <ImageBackground source={{ uri: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80' }} style={styles.image} imageStyle={styles.imageStyle}>
    <View style={styles.fallback}><ImageIcon size={22} color={colors.secondary} /><Text style={styles.label}>{label}</Text></View>
  </ImageBackground>
}
const styles = StyleSheet.create({ image: { minHeight: 150, overflow: 'hidden', backgroundColor: colors.border }, imageStyle: { borderRadius: radii.md, opacity: 0.28 }, fallback: { flex: 1, minHeight: 150, alignItems: 'center', justifyContent: 'center', gap: 8 }, label: { color: colors.secondary, fontWeight: '600', fontSize: 13 } })
