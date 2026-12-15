import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Bookmark, Compass } from 'lucide-react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState } from '@/components/ui/feedback'
import { colors, radii } from '@/constants/theme'
import { useCatalogue } from '@/features/catalogue/catalogue-context'

export function SavedScreen() {
  const router = useRouter()
  const { bookmarks } = useCatalogue()
  return <SafeAreaView edges={['top']} style={styles.screen}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}><View style={styles.content}>
    <Text style={styles.eyebrow}>YOUR SHORTLIST</Text><Text style={styles.title}>Saved products</Text><Text style={styles.subtitle}>Bookmarks are stored on this device in this phase.</Text>
    {bookmarks.length > 0 ? <View style={styles.empty}><View style={styles.emptyIcon}><Bookmark size={24} color={colors.secondary} /></View><Text style={styles.emptyTitle}>Saved on this device</Text><Text style={styles.emptyText}>You have {bookmarks.length} saved {bookmarks.length === 1 ? 'product' : 'products'}. Open a product to view it.</Text><Pressable accessibilityRole="button" onPress={() => router.push('/products')} style={styles.button}><Compass size={16} color={colors.card} /><Text style={styles.buttonText}>Browse products</Text></Pressable></View> : <View style={styles.empty}><EmptyState title="Nothing saved yet" message="Tap the bookmark on any tile to build your own shortlist." /><Pressable accessibilityRole="button" onPress={() => router.push('/categories')} style={styles.button}><Compass size={16} color={colors.card} /><Text style={styles.buttonText}>Explore categories</Text></Pressable></View>}
  </View></ScrollView></SafeAreaView>
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background }, scroll: { paddingBottom: 30 }, content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 22 }, eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.6 }, title: { color: colors.primary, fontSize: 28, fontWeight: '800', marginTop: 6 }, subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 6, marginBottom: 20 }, empty: { alignItems: 'center', paddingVertical: 42, paddingHorizontal: 26, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }, emptyIcon: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill, backgroundColor: colors.background }, emptyTitle: { color: colors.primary, fontSize: 18, fontWeight: '800', marginTop: 17 }, emptyText: { color: colors.muted, textAlign: 'center', fontSize: 13, lineHeight: 20, marginTop: 8 }, button: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, paddingVertical: 12, paddingHorizontal: 17, borderRadius: radii.md, backgroundColor: colors.primary }, buttonText: { color: colors.card, fontSize: 12, fontWeight: '800' } })
