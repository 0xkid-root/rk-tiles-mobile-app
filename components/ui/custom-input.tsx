import { useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions, type TextInputProps } from 'react-native'
import { Eye, EyeOff } from 'lucide-react-native'
import { colors, radii } from '@/constants/theme'

type Props = TextInputProps & { label: string; error?: string; secret?: boolean; keyboardType?: KeyboardTypeOptions }

export function CustomInput({ label, error, secret = false, secureTextEntry, style, ...props }: Props) {
  const [visible, setVisible] = useState(false)
  const hidden = secret ? !visible : secureTextEntry
  return <View style={styles.wrap}>
    <Text style={styles.label}>{label}</Text>
    <View style={[styles.field, error && styles.fieldError]}>
      <TextInput {...props} accessibilityLabel={props.accessibilityLabel ?? label} style={[styles.input, style]} placeholderTextColor={colors.muted} secureTextEntry={hidden} autoCapitalize={props.autoCapitalize ?? 'none'} />
      {secret && <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Hide password' : 'Show password'} onPress={() => setVisible(!visible)} hitSlop={10} style={styles.toggle}>{visible ? <EyeOff size={20} color={colors.muted} /> : <Eye size={20} color={colors.muted} />}</Pressable>}
    </View>
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </View>
}

const styles = StyleSheet.create({ wrap: { gap: 8 }, label: { color: colors.text, fontSize: 14, fontWeight: '600' }, field: { minHeight: 54, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, backgroundColor: colors.card, paddingHorizontal: 15 }, fieldError: { borderColor: colors.error }, input: { flex: 1, minHeight: 52, color: colors.text, fontSize: 15, paddingVertical: 10 }, toggle: { padding: 4 }, error: { color: colors.error, fontSize: 13 } })
