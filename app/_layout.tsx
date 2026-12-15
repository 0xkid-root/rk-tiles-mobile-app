import { useEffect } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { Stack, useRouter, useSegments } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { CatalogueProvider } from '@/features/catalogue/catalogue-context'
import { AuthProvider, useAuth } from '@/features/auth/auth-context'
import { colors } from '@/constants/theme'

function AppNavigator() {
  const { isReady, session } = useAuth()
  const segments = useSegments()
  const router = useRouter()
  const inCatalogue = segments[0] === '(catalogue)'
  const inAuth = segments[0] === 'auth'
  const needsRedirect = isReady && ((inCatalogue && !session) || (inAuth && !!session))

  useEffect(() => {
    if (!needsRedirect) return
    router.replace(inCatalogue ? '/auth/login' : '/home')
  }, [inCatalogue, needsRedirect, router])

  return <View style={styles.root}>
    <StatusBar style="dark" />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(catalogue)" />
      <Stack.Screen name="auth/login" />
      <Stack.Screen name="auth/signup" />
      <Stack.Screen name="auth/pending" />
    </Stack>
    {(!isReady || needsRedirect) && <View style={styles.guard}><ActivityIndicator size="large" color={colors.primary} /></View>}
  </View>
}

export default function RootLayout() {
  return <SafeAreaProvider><CatalogueProvider><AuthProvider><AppNavigator /></AuthProvider></CatalogueProvider></SafeAreaProvider>
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.background }, guard: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background } })
