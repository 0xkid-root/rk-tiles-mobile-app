import { Pressable, StyleSheet, Text } from 'react-native'
import { colors, radii } from '@/constants/theme'

type Props = { title: string; onPress: () => void; loading?: boolean; disabled?: boolean; loadingTitle?: string }

export function PrimaryButton({ title, onPress, loading = false, disabled = false, loadingTitle = 'Please wait…' }: Props) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled || loading} style={({ pressed }) => [styles.button, pressed && styles.pressed, (disabled || loading) && styles.disabled]}>
      <Text style={styles.label}>{loading ? loadingTitle : title}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({ button: { minHeight: 54, borderRadius: radii.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 }, pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] }, disabled: { opacity: 0.55 }, label: { color: colors.card, fontSize: 16, fontWeight: '700', letterSpacing: 0.2 } })
