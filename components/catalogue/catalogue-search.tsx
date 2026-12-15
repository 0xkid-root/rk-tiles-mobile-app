import { StyleSheet, TextInput, View } from 'react-native'
import { Search, X } from 'lucide-react-native'
import { colors, radii } from '@/constants/theme'

export function CatalogueSearch({ value, onChangeText, placeholder = 'Search tiles, styles or SKU', onSubmitEditing }: { value: string; onChangeText: (value: string) => void; placeholder?: string; onSubmitEditing?: () => void }) {
  return <View style={styles.wrap}><Search size={19} color={colors.muted} /><TextInput accessibilityLabel={placeholder} value={value} onChangeText={onChangeText} onSubmitEditing={onSubmitEditing} placeholder={placeholder} placeholderTextColor={colors.muted} autoCapitalize="none" returnKeyType="search" style={styles.input} />{value.length > 0 && <X onPress={() => onChangeText('')} size={17} color={colors.muted} />}</View>
}

const styles = StyleSheet.create({ wrap: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 15, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }, input: { flex: 1, minHeight: 48, color: colors.text, fontSize: 14 } })
