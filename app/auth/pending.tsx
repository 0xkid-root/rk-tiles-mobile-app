import { Link, useLocalSearchParams } from 'expo-router'
import { BadgeCheck, Clock3 } from 'lucide-react-native'
import { StyleSheet, Text, View } from 'react-native'
import { PrimaryButton } from '@/components/ui/primary-button'
import { ScreenHeader } from '@/components/ui/screen-header'
import { colors, radii } from '@/constants/theme'

export default function PendingApprovalScreen() {
  const { message } = useLocalSearchParams<{ message?: string }>()
  const signupMessage = typeof message === 'string' ? message : 'Your dealer registration has been submitted for review.'
  return <View style={styles.screen}><View style={styles.content}>
    <ScreenHeader />
    <View style={styles.card}>
      <View style={styles.icon}><Clock3 size={30} color={colors.secondary} /></View>
      <Text style={styles.eyebrow}>REGISTRATION RECEIVED</Text>
      <Text style={styles.title}>Thank you for joining us</Text>
      <Text style={styles.body}>{signupMessage} Your account is awaiting admin approval. Our team will verify your business details and get in touch once your account is approved.</Text>
      <View style={styles.status}><BadgeCheck size={19} color={colors.success} /><Text style={styles.statusText}>Pending approval</Text></View>
      <Link href="/auth/login" asChild><PrimaryButton title="Back to sign in" onPress={() => undefined} /></Link>
    </View>
    <Text style={styles.footer}>RK Tiles Dealer Network</Text>
  </View></View>
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: 22 }, content: { width: '100%', maxWidth: 440, alignSelf: 'center' }, card: { alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, padding: 24, gap: 15 }, icon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', marginBottom: 3 }, eyebrow: { color: colors.secondary, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 }, title: { color: colors.primary, textAlign: 'center', fontSize: 25, fontWeight: '800', letterSpacing: -0.4 }, body: { color: colors.muted, textAlign: 'center', fontSize: 15, lineHeight: 23 }, status: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.background, borderRadius: radii.pill, paddingHorizontal: 15, paddingVertical: 9, marginVertical: 3 }, statusText: { color: colors.text, fontSize: 13, fontWeight: '700' }, footer: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 20 } })
