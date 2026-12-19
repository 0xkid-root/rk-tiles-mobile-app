import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useState } from 'react'
import { useRouter } from 'expo-router'
import { ChevronRight, CircleHelp, FileText, LogOut, Mail, MapPin, Phone, ShieldCheck, UserRound, Bookmark, ShoppingBag, ClipboardList } from 'lucide-react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ProfileSkeleton } from '@/components/catalogue/skeletons'
import { colors, radii } from '@/constants/theme'
import { useCatalogue } from '@/features/catalogue/catalogue-context'
import { useAuth } from '@/features/auth/auth-context'

type SonnerToast = { success: (message: string) => void; error: (message: string) => void }

function getSonnerToast(): SonnerToast | null {
  try {
    // Reuse existing Sonner implementation when present in the app runtime.
    const mod = (globalThis as { require?: (id: string) => unknown }).require?.('sonner') as { toast?: SonnerToast } | undefined
    return mod?.toast ?? null
  } catch {
    return null
  }
}

export function ProfileScreen() {
  const router = useRouter()
  const { profile } = useCatalogue()
  const { signOut, isReady } = useAuth()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const hasProfile = Boolean(profile.ownerName || profile.businessName || profile.email || profile.mobile || profile.dealerId)
  const approvalLabel = profile.approvalStatus === 'approved' && profile.accountStatus === 'active' ? 'Approved dealer account' : 'Account not approved'

  async function handleLogoutPress() {
    if (isLoggingOut) return
    setIsLoggingOut(true)
    try {
      const result = await signOut()
      router.replace('/auth/login')
      const toast = getSonnerToast()
      if (result.serverLogout === 'failed') {
        toast?.error('Signed out locally. Server logout could not be completed.')
      } else {
        toast?.success('Logged out successfully.')
      }
    } finally {
      setIsLoggingOut(false)
    }
  }

  const action = (label: string) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') window.alert(label + '\n\nThis information is available from your RK Tiles representative.')
    else Alert.alert(label, 'This information is available from your RK Tiles representative.')
  }

  return <SafeAreaView edges={['top']} style={styles.screen}><ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    {!isReady && !hasProfile ? <ProfileSkeleton /> : <>
      <Text style={styles.eyebrow}>YOUR ACCOUNT</Text><Text style={styles.title}>Profile</Text>
      <View style={styles.profileCard}><View style={styles.avatar}><UserRound size={30} color={colors.card} /></View><View style={styles.profileCopy}><Text style={styles.dealer}>{profile.ownerName || 'Dealer'}</Text><Text style={styles.business}>{profile.businessName || 'Business name'}</Text><View style={styles.approval}><ShieldCheck size={14} color={colors.secondary} /><Text style={styles.approvalText}>{approvalLabel}</Text></View></View></View>
      <View style={styles.contactCard}>
        <Contact icon={<Mail size={16} color={colors.secondary} />} text={profile.email || 'Not available'} />
        <Contact icon={<Phone size={16} color={colors.secondary} />} text={profile.mobile || 'Not available'} />
        <Contact icon={<Phone size={16} color={colors.secondary} />} text={profile.alternateMobile || 'Alternate mobile not available'} />
        <Contact icon={<MapPin size={16} color={colors.secondary} />} text={profile.address || 'Address not available'} />
      </View>

      <Text style={styles.sectionLabel}>DEALER DETAILS</Text>
      <View style={styles.detailsCard}>
        <Detail label="Dealer ID" value={profile.dealerId || 'Not available'} />
        <Detail label="GST number" value={profile.gstNumber || 'Not available'} />
        <Detail label="Business type" value={profile.businessType || 'Not available'} />
        <Detail label="Approval status" value={profile.approvalStatus || 'Not available'} />
        <Detail label="Account status" value={profile.accountStatus || 'Not available'} last />
      </View>

      <Text style={styles.sectionLabel}>YOUR COLLECTION</Text>
      <View style={styles.menu}><MenuRow icon={<Bookmark size={18} color={colors.secondary} />} title="My Bookmarks" onPress={() => router.push('/saved')} /><MenuRow icon={<ShoppingBag size={18} color={colors.secondary} />} title="My Cart" onPress={() => router.push('/cart')} /><MenuRow icon={<ClipboardList size={18} color={colors.secondary} />} title="My Orders" onPress={() => router.push('/orders')} last /></View>
      <Text style={styles.sectionLabel}>INFORMATION</Text>
      <View style={styles.menu}><MenuRow icon={<CircleHelp size={18} color={colors.secondary} />} title="About RK Tiles" onPress={() => action('About RK Tiles')} /><MenuRow icon={<FileText size={18} color={colors.secondary} />} title="Privacy Policy" onPress={() => action('Privacy Policy')} /><MenuRow icon={<FileText size={18} color={colors.secondary} />} title="Terms and Conditions" onPress={() => action('Terms and Conditions')} last /></View>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: isLoggingOut, busy: isLoggingOut }} disabled={isLoggingOut} onPress={() => { void handleLogoutPress() }} style={[styles.logout, isLoggingOut && styles.logoutDisabled]}><LogOut size={17} color={colors.error} /><Text style={styles.logoutText}>{isLoggingOut ? 'Logging out...' : 'Log out'}</Text></Pressable>
      <View style={styles.footer}><MapPin size={14} color={colors.muted} /><Text style={styles.footerText}>Made for the spaces you shape.</Text></View>
    </>}
  </ScrollView></SafeAreaView>
}

function Contact({ icon, text }: { icon: React.ReactNode; text: string }) { return <View style={styles.contactRow}>{icon}<Text style={styles.contactText}>{text}</Text></View> }
function MenuRow({ icon, title, onPress, last = false }: { icon: React.ReactNode; title: string; onPress: () => void; last?: boolean }) { return <Pressable accessibilityRole="button" onPress={onPress} style={[styles.menuRow, !last && styles.menuDivider]}>{icon}<Text style={styles.menuText}>{title}</Text><ChevronRight size={17} color={colors.muted} /></Pressable> }
function Detail({ label, value, last = false }: { label: string; value: string; last?: boolean }) { return <View style={[styles.detailRow, !last && styles.menuDivider]}><Text style={styles.detailLabel}>{label}</Text><Text style={styles.detailValue}>{value}</Text></View> }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 32 },
  eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.6 },
  title: { color: colors.primary, fontSize: 28, fontWeight: '800', marginTop: 6 },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 20, padding: 17, borderRadius: radii.lg, backgroundColor: colors.primary },
  avatar: { width: 58, height: 58, borderRadius: radii.pill, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' },
  profileCopy: { flex: 1 },
  dealer: { color: colors.card, fontSize: 18, fontWeight: '800' },
  business: { color: colors.card, opacity: 0.78, fontSize: 13, marginTop: 2 },
  approval: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: colors.card, paddingHorizontal: 9, paddingVertical: 5, borderRadius: radii.pill, marginTop: 9 },
  approvalText: { color: colors.secondary, fontSize: 10, fontWeight: '700' },
  contactCard: { gap: 13, padding: 16, backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, marginTop: 12 },
  contactRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  contactText: { flex: 1, color: colors.text, fontSize: 13, lineHeight: 19 },
  sectionLabel: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.4, marginTop: 24, marginBottom: 9 },
  detailsCard: { paddingHorizontal: 14, backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border },
  detailRow: { paddingVertical: 13, gap: 4 },
  detailLabel: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  detailValue: { color: colors.text, fontSize: 13, lineHeight: 19 },
  menu: { overflow: 'hidden', paddingHorizontal: 14, backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border },
  menuRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  menuText: { flex: 1, color: colors.text, fontSize: 13, fontWeight: '600' },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, marginTop: 18, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  logoutDisabled: { opacity: 0.6 },
  logoutText: { color: colors.error, fontSize: 13, fontWeight: '800' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 22 },
  footerText: { color: colors.muted, fontSize: 11 },
})
