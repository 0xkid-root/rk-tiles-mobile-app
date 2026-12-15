import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ArrowRight, Truck } from 'lucide-react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors, radii } from '@/constants/theme'
import { transportCategories, transporters } from '@/features/transport/data'

export function TransportScreen() {
  const router = useRouter()

  return <SafeAreaView edges={['top']} style={styles.screen}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>DELIVERY SUPPORT</Text>
      <Text style={styles.title}>Transport</Text>
      <Text style={styles.subtitle}>Find the right vehicle for your tile delivery. Choose a category to view available transporters.</Text>

      <View style={styles.grid}>
        {transportCategories.map((category) => {
          const count = transporters.filter((item) => item.categoryId === category.id).length
          return <Pressable key={category.id} accessibilityRole="button" accessibilityLabel={`Open ${category.title} transporters`} onPress={() => router.push({ pathname: '/transporters', params: { category: category.id } })} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
            <Image source={category.image} style={styles.image} resizeMode="cover" />
            <View style={styles.cardBody}>
              <View style={styles.cardTop}>
                <View style={[styles.iconWrap, { backgroundColor: category.accent }]}><Truck size={16} color={colors.primary} /></View>
                <Text style={styles.count}>{count} {count === 1 ? 'option' : 'options'}</Text>
              </View>
              <Text style={styles.cardTitle}>{category.title}</Text>
              <Text style={styles.cardText}>{category.description}</Text>
              <View style={styles.linkRow}><Text style={styles.linkText}>View transporters</Text><ArrowRight size={14} color={colors.secondary} /></View>
            </View>
          </Pressable>
        })}
      </View>
    </ScrollView>
  </SafeAreaView>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 32 },
  eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.6 },
  title: { color: colors.primary, fontSize: 28, fontWeight: '800', marginTop: 6 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 6, marginBottom: 18 },
  grid: { gap: 14 },
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  pressed: { opacity: 0.94 },
  image: { width: '100%', height: 170, backgroundColor: colors.border },
  cardBody: { padding: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  iconWrap: { width: 32, height: 32, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
  count: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  cardTitle: { color: colors.primary, fontSize: 18, fontWeight: '800', marginTop: 10 },
  cardText: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  linkText: { color: colors.secondary, fontSize: 12, fontWeight: '800' },
})
