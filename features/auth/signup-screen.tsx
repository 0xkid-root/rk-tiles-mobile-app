import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Link, useRouter } from 'expo-router'
import { CustomInput } from '@/components/ui/custom-input'
import { PrimaryButton } from '@/components/ui/primary-button'
import { ScreenHeader } from '@/components/ui/screen-header'
import { colors, radii } from '@/constants/theme'
import { AuthApiError } from '@/features/auth/auth-api'
import { useAuth } from '@/features/auth/auth-context'

const initialForm = {
  ownerName: '', businessName: '', email: '', password: '', confirmPassword: '', mobile: '', alternateMobile: '',
  gstNumber: '', businessType: '', street: '', city: '', state: '', pincode: '', country: '',
}

export function SignupScreen() {
  const router = useRouter()
  const { signUp } = useAuth()
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)

  function update(key: keyof typeof initialForm, value: string) {
    setForm(current => ({ ...current, [key]: value }))
    setErrors(current => ({ ...current, [key]: '' }))
  }

  async function submit() {
    if (loading) return
    const next: Record<string, string> = {}
    if (form.ownerName.trim().length < 2) next.ownerName = 'Enter the owner name.'
    if (form.businessName.trim().length < 2) next.businessName = 'Enter the business name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address.'
    if (form.password.length < 6) next.password = 'Use at least 6 characters.'
    if (!form.confirmPassword || form.confirmPassword !== form.password) next.confirmPassword = 'Passwords must match.'
    if (form.mobile.replace(/\D/g, '').length < 10) next.mobile = 'Enter a valid mobile number.'
    if (form.alternateMobile.trim() && form.alternateMobile.replace(/\D/g, '').length < 10) next.alternateMobile = 'Enter a valid alternate mobile number.'
    if (!form.street.trim()) next.street = 'Enter the street address.'
    if (!form.city.trim()) next.city = 'Enter the city.'
    if (!form.state.trim()) next.state = 'Enter the state.'
    if (!form.pincode.trim()) next.pincode = 'Enter the pincode.'
    if (!form.country.trim()) next.country = 'Enter the country.'
    setErrors(next)
    if (Object.keys(next).length) return

    setLoading(true)
    try {
      const response = await signUp({
        ownerName: form.ownerName.trim(),
        businessName: form.businessName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        mobile: form.mobile.trim(),
        address: {
          street: form.street.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
          country: form.country.trim(),
        },
        ...(form.alternateMobile.trim() ? { alternateMobile: form.alternateMobile.trim() } : {}),
        ...(form.gstNumber.trim() ? { gstNumber: form.gstNumber.trim() } : {}),
        ...(form.businessType.trim() ? { businessType: form.businessType.trim() } : {}),
      })
      router.replace({ pathname: '/auth/pending', params: { message: response.message } })
    } catch (error) {
      if (error instanceof AuthApiError) {
        setErrors(current => ({ ...current, ...error.fieldErrors }))
        if (!Object.keys(error.fieldErrors).length) setErrors(current => ({ ...current, form: error.message }))
      } else {
        setErrors(current => ({ ...current, form: 'Unable to complete registration. Please try again.' }))
      }
    } finally {
      setLoading(false)
    }
  }

  return <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.container}>
        <ScreenHeader />
        <View style={styles.intro}><Text style={styles.eyebrow}>JOIN OUR DEALER NETWORK</Text><Text style={styles.title}>Create your account</Text><Text style={styles.subtitle}>Tell us a little about your business to get started.</Text></View>
        <View style={styles.form}>
          <CustomInput label="Owner name" placeholder="Your full name" value={form.ownerName} onChangeText={v => update('ownerName', v)} autoCapitalize="words" error={errors.ownerName} />
          <CustomInput label="Business name" placeholder="Registered business name" value={form.businessName} onChangeText={v => update('businessName', v)} autoCapitalize="words" error={errors.businessName} />
          <CustomInput label="Email address" placeholder="you@business.com" value={form.email} onChangeText={v => update('email', v)} keyboardType="email-address" autoComplete="email" error={errors.email} />
          <CustomInput label="Password" placeholder="At least 6 characters" value={form.password} onChangeText={v => update('password', v)} secret error={errors.password} />
          <CustomInput label="Confirm password" placeholder="Re-enter your password" value={form.confirmPassword} onChangeText={v => update('confirmPassword', v)} secret error={errors.confirmPassword} />
          <CustomInput label="Mobile number" placeholder="+91 98765 43210" value={form.mobile} onChangeText={v => update('mobile', v)} keyboardType="phone-pad" error={errors.mobile} />
          <CustomInput label="Alternate mobile (optional)" placeholder="+91 98765 43210" value={form.alternateMobile} onChangeText={v => update('alternateMobile', v)} keyboardType="phone-pad" error={errors.alternateMobile} />
          <CustomInput label="GST number (optional)" placeholder="GST number" value={form.gstNumber} onChangeText={v => update('gstNumber', v)} autoCapitalize="characters" error={errors.gstNumber} />
          <CustomInput label="Business type (optional)" placeholder="Business type" value={form.businessType} onChangeText={v => update('businessType', v)} autoCapitalize="words" error={errors.businessType} />
          <Text style={styles.section}>Business address</Text>
          <CustomInput label="Street" placeholder="Street address" value={form.street} onChangeText={v => update('street', v)} autoCapitalize="words" error={errors.street ?? errors['address.street']} />
          <CustomInput label="City" placeholder="City" value={form.city} onChangeText={v => update('city', v)} autoCapitalize="words" error={errors.city ?? errors['address.city']} />
          <CustomInput label="State" placeholder="State" value={form.state} onChangeText={v => update('state', v)} autoCapitalize="words" error={errors.state ?? errors['address.state']} />
          <CustomInput label="Pincode" placeholder="Pincode" value={form.pincode} onChangeText={v => update('pincode', v)} keyboardType="number-pad" error={errors.pincode ?? errors['address.pincode']} />
          <CustomInput label="Country" placeholder="Country" value={form.country} onChangeText={v => update('country', v)} autoCapitalize="words" error={errors.country ?? errors['address.country']} />
          {!!errors.form && <Text accessibilityRole="alert" style={styles.formError}>{errors.form}</Text>}
          <PrimaryButton title="Submit registration" onPress={submit} loading={loading} disabled={loading} />
        </View>
        <View style={styles.footer}><Text style={styles.footerText}>Already registered?</Text><Link href="/auth/login" style={styles.link}>Sign in</Link></View>
        <Text style={styles.note}>Your dealer account will be reviewed before access is approved.</Text>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background }, scroll: { flexGrow: 1, paddingHorizontal: 22, paddingVertical: 26 }, container: { width: '100%', maxWidth: 440, alignSelf: 'center' }, intro: { marginBottom: 20 }, eyebrow: { color: colors.secondary, fontSize: 11, fontWeight: '800', letterSpacing: 1.6, marginBottom: 8 }, title: { color: colors.primary, fontSize: 28, lineHeight: 36, fontWeight: '800', letterSpacing: -0.5 }, subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 7 }, form: { gap: 14, backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: radii.lg, padding: 18, shadowColor: colors.primary, shadowOpacity: 0.04, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 1 }, section: { color: colors.primary, fontSize: 14, fontWeight: '800', marginTop: 4 }, formError: { color: colors.error, fontSize: 13, lineHeight: 19 }, footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 20 }, footerText: { color: colors.muted, fontSize: 14 }, link: { color: colors.secondary, fontWeight: '700', fontSize: 14 }, note: { color: colors.muted, textAlign: 'center', fontSize: 12, lineHeight: 18, marginTop: 16 } })
