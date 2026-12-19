import { ImageBackground, Pressable, StyleSheet, Text, View } from 'react-native'
import { ArrowUpRight } from 'lucide-react-native'
import { colors, radii } from '@/constants/theme'
import type { ImageSourcePropType } from 'react-native'

export function CategoryCard({ name, count, image, onPress }: { name: string; count: number; image: ImageSourcePropType; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`Browse ${name}, ${count} ${count === 1 ? 'product' : 'products'}`} onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <ImageBackground source={image} resizeMode="cover" style={styles.image} imageStyle={styles.imageStyle}>
      <View style={styles.scrim} />
      <View style={styles.copy}>
        <View style={styles.textWrap}>
          <Text numberOfLines={2} style={styles.name}>{name}</Text>
          <Text numberOfLines={1} style={styles.count}>{count} {count === 1 ? 'design' : 'designs'}</Text>
        </View>
        <View style={styles.arrow}><ArrowUpRight size={15} color={colors.primary} /></View>
      </View>
    </ImageBackground>
  </Pressable>
}

const styles = StyleSheet.create({
  card: { minWidth: 0, width: '100%', overflow: 'hidden', borderRadius: radii.lg, backgroundColor: colors.border },
  pressed: { opacity: 0.92 },
  image: { height: 150, justifyContent: 'flex-end', backgroundColor: colors.border },
  imageStyle: { borderRadius: radii.lg, backgroundColor: colors.border },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(20,43,74,0.32)' },
  copy: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, padding: 12 },
  textWrap: { flex: 1, minWidth: 0 },
  name: { color: colors.card, fontSize: 13, lineHeight: 17, fontWeight: '800' },
  count: { color: colors.card, fontSize: 10, opacity: 0.92, marginTop: 4 },
  arrow: { height: 28, width: 28, borderRadius: radii.pill, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
})
