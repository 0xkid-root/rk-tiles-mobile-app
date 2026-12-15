import { useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ArrowLeft, ArrowUpDown, SlidersHorizontal } from 'lucide-react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CatalogueSearch } from '@/components/catalogue/catalogue-search'
import { FilterSheet, defaultFilters, type ProductFilters } from '@/components/catalogue/filter-sheet'
import { ProductCard } from '@/components/catalogue/product-card'
import { EmptyState, ErrorState, LoadingIndicator } from '@/components/ui/feedback'
import { colors, radii } from '@/constants/theme'
import { useCategories, useProducts } from '@/features/catalogue/use-catalogue-data'

export function ProductsScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ category?: string; search?: string }>()
  const initialCategory = typeof params.category === 'string' ? params.category : ''
  const [search, setSearch] = useState(params.search ?? '')
  const [filters, setFilters] = useState<ProductFilters>({ ...defaultFilters, category: initialCategory })
  const [draft, setDraft] = useState(filters)
  const [sheetOpen, setSheetOpen] = useState(false)
  const categoriesState = useCategories()
  const productsState = useProducts(filters.category || undefined)

  useEffect(() => {
    const category = typeof params.category === 'string' ? params.category : ''
    setFilters((current) => ({ ...current, category }))
    setSearch(typeof params.search === 'string' ? params.search : '')
  }, [params.category, params.search])

  const activeCategory = categoriesState.data.find((category) => (category.backendId ?? category.id) === filters.category)
  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase()
    const result = productsState.data.filter((product) => {
      const matchesSearch = !query || `${product.name} ${product.sku} ${product.finish} ${product.size} ${product.surface ?? ''} ${product.color ?? ''}`.toLowerCase().includes(query)
      const matchesPrice = !filters.price || (product.hasPrice !== false && (filters.price === 'Under ₹60' ? product.price < 60 : filters.price === '₹60 – ₹80' ? product.price >= 60 && product.price <= 80 : product.price > 80))
      return matchesSearch && matchesPrice && (!filters.size || product.size === filters.size) && (!filters.finish || product.finish === filters.finish)
    })
    if (filters.sort === 'Price: low to high') result.sort((a, b) => a.price - b.price)
    if (filters.sort === 'Price: high to low') result.sort((a, b) => b.price - a.price)
    if (filters.sort === 'Newest') result.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
    if (filters.sort === 'Featured') result.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)))
    return result
  }, [filters, productsState.data, search])

  const filterCount = [filters.category, filters.price, filters.size, filters.finish].filter(Boolean).length
  const openSheet = () => { setDraft(filters); setSheetOpen(true) }

  return <SafeAreaView edges={['top']} style={styles.screen}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}><View style={styles.content}>
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.back}><ArrowLeft size={18} color={colors.primary} /><Text style={styles.backText}>Back to browsing</Text></Pressable>
    <Text style={styles.eyebrow}>{activeCategory ? 'THE COLLECTION' : 'RK TILES CATALOGUE'}</Text><Text style={styles.title}>{activeCategory?.name ?? 'All products'}</Text><Text style={styles.subtitle}>{activeCategory?.description ?? 'A considered collection of surfaces for every kind of space.'}</Text>
    <CatalogueSearch value={search} onChangeText={setSearch} placeholder="Search by name, finish or SKU" />
    <View style={styles.toolRow}><Pressable accessibilityRole="button" accessibilityLabel="Open product filters" onPress={openSheet} style={[styles.toolButton, filterCount > 0 && styles.toolButtonActive]}><SlidersHorizontal size={16} color={filterCount > 0 ? colors.card : colors.primary} /><Text style={[styles.toolText, filterCount > 0 && styles.toolTextActive]}>Filter{filterCount > 0 ? ` (${filterCount})` : ''}</Text></Pressable><Pressable accessibilityRole="button" onPress={openSheet} style={styles.sortButton}><ArrowUpDown size={15} color={colors.secondary} /><Text style={styles.sortText}>{filters.sort}</Text></Pressable></View>
    {productsState.isLoading ? <LoadingIndicator label="Loading products…" /> : productsState.error ? <View style={styles.state}><ErrorState title="Products unavailable" message={productsState.error} /><Pressable accessibilityRole="button" onPress={productsState.retry} style={styles.retry}><Text style={styles.retryText}>Try again</Text></Pressable></View> : <>
      <View style={styles.results}><Text style={styles.resultsCount}>{filteredProducts.length} {filteredProducts.length === 1 ? 'design' : 'designs'}</Text>{activeCategory && <Pressable accessibilityRole="button" onPress={() => setFilters({ ...filters, category: '' })}><Text style={styles.clearCategory}>Clear category</Text></Pressable>}</View>
      {filteredProducts.length > 0 ? <View style={styles.grid}>{filteredProducts.map((product) => <View key={product.id} style={styles.gridItem}><ProductCard product={product} onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.slug ?? product.id } })} /></View>)}</View> : <View style={styles.empty}><EmptyState title={filters.category ? 'No products in this category' : 'No tiles found'} message={filters.category ? 'There are no active products available in this collection yet.' : 'Try a different search or clear your filters to see more designs.'} /><Pressable accessibilityRole="button" onPress={() => { setSearch(''); setFilters(defaultFilters) }} style={styles.reset}><Text style={styles.resetText}>Clear search & filters</Text></Pressable></View>}
    </>}
  </View></ScrollView><FilterSheet visible={sheetOpen} value={draft} categories={categoriesState.data} products={productsState.data} onChange={setDraft} onClose={() => setSheetOpen(false)} onApply={() => { setFilters(draft); setSheetOpen(false) }} onClear={() => { setDraft(defaultFilters); setFilters(defaultFilters) }} /></SafeAreaView>
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background }, scroll: { paddingBottom: 30 }, content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20 }, back: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingVertical: 11, paddingRight: 10 }, backText: { color: colors.secondary, fontSize: 12, fontWeight: '700' }, eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.6, marginTop: 8 }, title: { color: colors.primary, fontSize: 28, fontWeight: '800', marginTop: 5 }, subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 5, marginBottom: 17 }, toolRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }, toolButton: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 14 }, toolButtonActive: { backgroundColor: colors.primary, borderColor: colors.primary }, toolText: { color: colors.primary, fontSize: 12, fontWeight: '700' }, toolTextActive: { color: colors.card }, sortButton: { flex: 1, minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 7, paddingHorizontal: 4 }, sortText: { color: colors.secondary, fontSize: 12, fontWeight: '700' }, results: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, marginBottom: 11 }, resultsCount: { color: colors.muted, fontSize: 12, fontWeight: '700' }, clearCategory: { color: colors.secondary, fontSize: 12, fontWeight: '700' }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, gridItem: { width: '48%', flexGrow: 1, maxWidth: '49%' }, empty: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }, state: { alignItems: 'center', paddingVertical: 26 }, retry: { paddingVertical: 10, paddingHorizontal: 18 }, retryText: { color: colors.secondary, fontSize: 14, fontWeight: '700' }, reset: { paddingTop: 12 }, resetText: { color: colors.secondary, fontSize: 13, fontWeight: '700' } })
