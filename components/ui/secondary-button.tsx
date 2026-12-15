import { Pressable, StyleSheet, Text } from 'react-native'
import { colors, radii } from '@/constants/theme'

type Props = { title: string; onPress: () => void }

export function SecondaryButton({ title, onPress }: Props) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.button, pressed && { opacity: 0.72 }]}><Text style={styles.label}>{title}</Text></Pressable>
}

const styles = StyleSheet.create({ button: { minHeight: 52, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 }, label: { color: colors.primary, fontWeight: '700', fontSize: 15 } })
