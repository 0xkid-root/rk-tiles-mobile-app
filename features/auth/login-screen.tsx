import { useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Link, useRouter } from 'expo-router'
import { Check } from 'lucide-react-native'
import { CustomInput } from '@/components/ui/custom-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { ScreenHeader } from '@/components/ui/screen-header'
import { colors, radii } from '@/constants/theme'
import { AuthApiError } from '@/features/auth/auth-api'
import { useAuth } from '@/features/auth/auth-context'

export function LoginScreen() {
  const router = useRouter()
  const { signIn, restoreError } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})

  async function submit() {
    if (loading) return
    const nextErrors: { email?: string; password?: string } = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Enter a valid email address.'
    if (!password) nextErrors.password = 'Enter your password.'
    setErrors(nextErrors)
    setError('')
    if (Object.keys(nextErrors).length) return

    setLoading(true)
    try {
      await signIn({ email: email.trim(), password }, remember)
      router.replace('/home')
    } catch (cause) {
      setError(cause instanceof AuthApiError ? cause.message : 'Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.container}>
        <ScreenHeader />
        <View style={styles.intro}><Text style={styles.eyebrow}>DEALER PORTAL</Text><Text style={styles.title}>Welcome back</Text><Text style={styles.subtitle}>Sign in to explore the RK Tiles collection.</Text></View>
        <View style={styles.form}>
          <CustomInput label="Email address" placeholder="you@business.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="username" returnKeyType="next" error={errors.email} />
          <CustomInput label="Password" placeholder="Enter your password" value={password} onChangeText={setPassword} secret autoComplete="current-password" returnKeyType="done" onSubmitEditing={submit} error={errors.password} />
          <View style={styles.options}>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: remember }} onPress={() => setRemember(!remember)} style={styles.remember}>
              <View style={[styles.checkbox, remember && styles.checked]}>{remember && <Check size={13} color={colors.card} strokeWidth={3} />}</View><Text style={styles.optionText}>Remember me</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => Alert.alert('Forgot password', 'Password recovery is not part of this authentication phase.')}><Text style={styles.linkText}>Forgot password?</Text></Pressable>
          </View>
          {!!restoreError && <Text accessibilityRole="alert" style={styles.error}>{restoreError}</Text>}
          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          <PrimaryButton title="Sign in" onPress={submit} loading={loading} disabled={loading} />
        </View>
        <View style={styles.footer}><Text style={styles.footerText}>New to RK Tiles?</Text><Link href="/auth/signup" style={styles.linkText}>Create dealer account</Link></View>
        <Text style={styles.legal}>Access is available to registered RK Tiles dealers.</Text>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background }, scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 32 }, container: { width: '100%', maxWidth: 440, alignSelf: 'center' }, intro: { marginBottom: 25 }, eyebrow: { color: colors.secondary, fontSize: 11, fontWeight: '800', letterSpacing: 1.8, marginBottom: 9 }, title: { color: colors.primary, fontSize: 30, lineHeight: 38, fontWeight: '800', letterSpacing: -0.6 }, subtitle: { color: colors.muted, fontSize: 15, lineHeight: 23, marginTop: 8 }, form: { gap: 18, backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: radii.lg, padding: 20, shadowColor: colors.primary, shadowOpacity: 0.05, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 2 }, options: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: -2 }, remember: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 36 }, checkbox: { width: 19, height: 19, borderRadius: 5, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card }, checked: { backgroundColor: colors.primary, borderColor: colors.primary }, optionText: { color: colors.muted, fontSize: 13 }, linkText: { color: colors.secondary, fontSize: 13, fontWeight: '700' }, error: { color: colors.error, fontSize: 13, lineHeight: 19 }, footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 24 }, footerText: { color: colors.muted, fontSize: 14 }, legal: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 25 } })
