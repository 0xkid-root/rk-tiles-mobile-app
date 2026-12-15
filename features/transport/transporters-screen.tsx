import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ArrowLeft, MapPin, Phone, Truck } from 'lucide-react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState } from '@/components/ui/feedback'
import { colors, radii } from '@/constants/theme'
import { transportCategories, transporters } from '@/features/transport/data'
import type { TransportCategoryId } from '@/features/transport/types'

const validCategory = (value: string): value is TransportCategoryId => transportCategories.some((category) => category.id === value)

export function TransportersScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ category?: string }>()
  const categoryId = typeof params.category === 'string' && validCategory(params.category) ? params.category : 'auto-rickshaw'
  const category = transportCategories.find((item) => item.id === categoryId) ?? transportCategories[0]
  const list = transporters.filter((item) => item.categoryId === category.id)

  return <SafeAreaView edges={['top']} style={styles.screen}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><ArrowLeft size={19} color={colors.primary} /></Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>TRANSPORT CATEGORY</Text>
          <Text style={styles.title}>{category.title}</Text>
          <Text style={styles.subtitle}>{list.length} {list.length === 1 ? 'transporter available' : 'transporters available'}</Text>
        </View>
      </View>

      {list.length === 0 ? <EmptyState title="No transporters available" message="Transporter details for this category will appear here when available." /> : <View style={styles.list}>
        {list.map((item) => (
          <View key={item.id} style={styles.card}>
            <Image source={item.image} style={styles.image} resizeMode="cover" />
            <View style={styles.body}>
              <View style={styles.topRow}>
                <View style={styles.typePill}><Truck size={13} color={colors.secondary} /><Text style={styles.typeText}>{item.vehicleType}</Text></View>
                <Text style={styles.availability}>{item.availability}</Text>
              </View>
              <Text style={styles.name}>{item.vehicleName}</Text>
              <Text style={styles.reg}>Reg. No: {item.registrationNumber}</Text>

              <View style={styles.infoBlock}>
                <InfoRow label="Transporter / Driver" value={item.driverName} />
                <InfoRow label="Contact number" value={item.contactNumber} />
                <InfoRow label="Address" value={item.address} />
                <InfoRow label="Vehicle details" value={item.details} last />
              </View>

              <View style={styles.footerRow}>
                <View style={styles.addressHint}><MapPin size={14} color={colors.muted} /><Text numberOfLines={1} style={styles.addressHintText}>{item.address}</Text></View>
                <Pressable accessibilityRole="button" accessibilityLabel={`Call ${item.driverName}`} onPress={() => { void Linking.openURL(`tel:${item.contactNumber}`) }} style={({ pressed }) => [styles.callButton, pressed && styles.pressed]}>
                  <Phone size={15} color={colors.card} />
                  <Text style={styles.callText}>Call</Text>
                </Pressable>
              </View>
            </View>
          </View>
        ))}
      </View>}
    </ScrollView>
  </SafeAreaView>
}

function InfoRow({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return <View style={[styles.infoRow, !last && styles.infoDivider]}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 18 },
  back: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  headerCopy: { flex: 1 },
  eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: colors.primary, fontSize: 26, fontWeight: '800', marginTop: 4 },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: 4 },
  list: { gap: 14 },
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  image: { width: '100%', height: 190, backgroundColor: colors.border },
  body: { padding: 14 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  typePill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  typeText: { color: colors.secondary, fontSize: 11, fontWeight: '700' },
  availability: { color: colors.secondary, fontSize: 11, fontWeight: '700' },
  name: { color: colors.primary, fontSize: 19, fontWeight: '800', marginTop: 12 },
  reg: { color: colors.muted, fontSize: 12, marginTop: 4 },
  infoBlock: { marginTop: 14, paddingHorizontal: 12, borderRadius: radii.md, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  infoRow: { paddingVertical: 11, gap: 4 },
  infoDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  infoLabel: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  infoValue: { color: colors.text, fontSize: 13, lineHeight: 19 },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 14 },
  addressHint: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  addressHintText: { flex: 1, color: colors.muted, fontSize: 11 },
  callButton: { minHeight: 40, paddingHorizontal: 16, borderRadius: radii.md, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', gap: 8 },
  callText: { color: colors.card, fontSize: 13, fontWeight: '800' },
  pressed: { opacity: 0.9 },
})
