import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import type { ReactNode } from 'react'
import { Check, X } from 'lucide-react-native'
import { colors, radii } from '@/constants/theme'
import type { Category, Product } from '@/features/catalogue/types'

export type ProductFilters = { category: string; price: string; size: string; finish: string; sort: string }
export const defaultFilters: ProductFilters = { category: '', price: '', size: '', finish: '', sort: 'Featured' }

export function FilterSheet({ visible, value, categories, products, onChange, onClose, onApply, onClear }: { visible: boolean; value: ProductFilters; categories: Category[]; products: Product[]; onChange: (value: ProductFilters) => void; onClose: () => void; onApply: () => void; onClear: () => void }) {
  const set = (key: keyof ProductFilters, next: string) => onChange({ ...value, [key]: value[key] === next ? '' : next })
  const finishes = [...new Set(products.map((product) => product.finish).filter(Boolean))]
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}><Pressable accessibilityLabel="Close filters" onPress={onClose} style={styles.backdrop} /><View style={styles.sheet}>
      <View style={styles.grabber} /><View style={styles.header}><View><Text style={styles.kicker}>REFINE YOUR SELECTION</Text><Text style={styles.title}>Filters & sort</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Close filters" onPress={onClose} style={styles.close}><X size={19} color={colors.primary} /></Pressable></View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <FilterGroup title="Category">{categories.map((category) => <Chip key={category.id} label={category.name} active={value.category === (category.backendId ?? category.id)} onPress={() => set('category', category.backendId ?? category.id)} />)}</FilterGroup>
        <FilterGroup title="Price per sq. ft.">{['Under ₹60', '₹60 – ₹80', 'Above ₹80'].map((price) => <Chip key={price} label={price} active={value.price === price} onPress={() => set('price', price)} />)}</FilterGroup>
        <FilterGroup title="Size">{[...new Set(products.map((product) => product.size).filter(Boolean))].map((size) => <Chip key={size} label={size} active={value.size === size} onPress={() => set('size', size)} />)}</FilterGroup>
        <FilterGroup title="Finish">{finishes.map((finish) => <Chip key={finish} label={finish} active={value.finish === finish} onPress={() => set('finish', finish)} />)}</FilterGroup>
        <FilterGroup title="Sort by">{['Featured', 'Price: low to high', 'Price: high to low', 'Newest'].map((sort) => <Chip key={sort} label={sort} active={value.sort === sort} onPress={() => onChange({ ...value, sort })} />)}</FilterGroup>
      </ScrollView>
      <View style={styles.actions}><Pressable accessibilityRole="button" onPress={onClear} style={styles.clear}><Text style={styles.clearText}>Clear all</Text></Pressable><Pressable accessibilityRole="button" onPress={onApply} style={styles.apply}><Text style={styles.applyText}>Show products</Text></Pressable></View>
    </View></View>
  </Modal>
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) { return <View style={styles.group}><Text style={styles.groupTitle}>{title}</Text><View style={styles.chips}>{children}</View></View> }
function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) { return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={[styles.chip, active && styles.chipActive]}><Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>{active && <Check size={14} color={colors.card} />}</Pressable> }

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(20,43,74,0.38)' },
  backdrop: { ...StyleSheet.absoluteFill },
  sheet: { maxHeight: '90%', backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 10, paddingHorizontal: 22, paddingBottom: 24 },
  grabber: { width: 42, height: 4, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 19 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 17, borderBottomWidth: 1, borderColor: colors.border },
  kicker: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: colors.primary, fontSize: 23, fontWeight: '800', marginTop: 4 },
  close: { width: 38, height: 38, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  content: { paddingTop: 15, paddingBottom: 18, gap: 21 },
  group: { gap: 11 },
  groupTitle: { color: colors.primary, fontSize: 14, fontWeight: '800' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.border, borderRadius: radii.pill, backgroundColor: colors.card, paddingHorizontal: 13, paddingVertical: 8 },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontSize: 12, fontWeight: '600' },
  chipTextActive: { color: colors.card },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 13, borderTopWidth: 1, borderColor: colors.border },
  clear: { minHeight: 50, justifyContent: 'center', paddingHorizontal: 10 },
  clearText: { color: colors.secondary, fontSize: 14, fontWeight: '700' },
  apply: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', borderRadius: radii.md, backgroundColor: colors.primary },
  applyText: { color: colors.card, fontSize: 14, fontWeight: '800' },
})
