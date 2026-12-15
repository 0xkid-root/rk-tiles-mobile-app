import { ImageBackground, Pressable, StyleSheet, Text, View } from 'react-native'
import { ArrowUpRight } from 'lucide-react-native'
import { colors, radii } from '@/constants/theme'
import type { ImageSourcePropType } from 'react-native'

export function CategoryCard({ name, count, image, onPress }: { name: string; count: number; image: ImageSourcePropType; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`Browse ${name}, ${count} ${count === 1 ? 'product' : 'products'}`} onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <ImageBackground source={image} resizeMode="cover" style={styles.image} imageStyle={styles.imageStyle}>
      <View style={styles.scrim} />
      <View style={styles.copy}><View><Text style={styles.name}>{name}</Text><Text style={styles.count}>{count} curated {count === 1 ? 'design' : 'designs'}</Text></View><View style={styles.arrow}><ArrowUpRight size={16} color={colors.primary} /></View></View>
    </ImageBackground>
  </Pressable>
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 0, overflow: 'hidden', borderRadius: radii.lg, backgroundColor: colors.primary },
  pressed: { opacity: 0.9 },
  image: { height: 166, justifyContent: 'flex-end' },
  imageStyle: { borderRadius: radii.lg },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(20,43,74,0.30)' },
  copy: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', padding: 14 },
  name: { color: colors.card, fontSize: 16, fontWeight: '800' },
  count: { color: colors.card, fontSize: 11, opacity: 0.9, marginTop: 5 },
  arrow: { height: 30, width: 30, borderRadius: radii.pill, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
})
