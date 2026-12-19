import { useCallback, useEffect, useMemo, useState } from "react"
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { useLocalSearchParams, useRouter } from "expo-router"
import { ArrowLeft, ArrowUpDown, RefreshCw, SlidersHorizontal } from "lucide-react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { CatalogueSearch } from "@/components/catalogue/catalogue-search"
import { FilterSheet, defaultFilters, type ProductFilters } from "@/components/catalogue/filter-sheet"
import { ProductCard } from "@/components/catalogue/product-card"
import { ProductSkeleton } from "@/components/catalogue/skeletons"
import { EmptyState, ErrorState } from "@/components/ui/feedback"
import { colors, radii } from "@/constants/theme"
import { useCategories, useProducts } from "@/features/catalogue/use-catalogue-data"

function matchesPrice(price: number, filter: string) {
  if (!filter) return true
  const f = filter.toLowerCase()
  if (f.includes("under")) return price < 60
  if (f.includes("above")) return price > 80
  if (f.includes("60") && f.includes("80")) return price >= 60 && price <= 80
  return true
}

export function ProductsScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ category?: string; search?: string }>()
  const initialCategory = typeof params.category === "string" ? params.category : ""
  const [search, setSearch] = useState(params.search ?? "")
  const [filters, setFilters] = useState<ProductFilters>({ ...defaultFilters, category: initialCategory })
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sortAsc, setSortAsc] = useState(true)
  const insets = useSafeAreaInsets()
  const tabBarHeight = 62 + Math.max(insets.bottom, 8)
  const categoriesState = useCategories()
  const productsState = useProducts(filters.category || undefined)
  const categoryId = typeof params.category === "string" ? params.category : ""
  const searchParam = typeof params.search === "string" ? params.search : ""
  useEffect(() => { setFilters((current) => current.category === categoryId ? current : { ...current, category: categoryId }) }, [categoryId])
  useEffect(() => { setSearch(searchParam) }, [searchParam])

  const filtered = useMemo(() => productsState.data.filter((product) => {
    if (search && !product.name.toLowerCase().includes(search.toLowerCase()) && !product.sku.toLowerCase().includes(search.toLowerCase())) return false
    if (filters.size && product.size !== filters.size) return false
    if (filters.finish && product.finish !== filters.finish) return false
    if (!matchesPrice(product.price, filters.price)) return false
    return true
  }).sort((a, b) => {
    if (filters.sort === "Price: low to high") return a.price - b.price
    if (filters.sort === "Price: high to low") return b.price - a.price
    if (filters.sort === "Newest") return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    return sortAsc ? a.price - b.price : b.price - a.price
  }), [filters.finish, filters.price, filters.size, filters.sort, productsState.data, search, sortAsc])

  const activeCategory = categoriesState.data.find((category) => (category.backendId ?? category.id) === filters.category)
  const showSkeleton = productsState.isLoading && productsState.data.length === 0
  const refreshing = (productsState.isRefreshing || categoriesState.isRefreshing) && productsState.data.length > 0

  const onRefresh = useCallback(() => {
    if (productsState.isRefreshing || categoriesState.isRefreshing) return
    void Promise.all([productsState.refresh({ force: true }), categoriesState.refresh({ force: true })])
  }, [productsState, categoriesState])

  return <SafeAreaView edges={["top"]} style={styles.screen}>
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        {filters.category ? <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><ArrowLeft size={19} color={colors.primary} /></Pressable> : null}
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>RK TILES</Text>
          <Text numberOfLines={1} style={styles.title}>{activeCategory ? activeCategory.name : "All Products"}</Text>
          <Text style={styles.subtitle}>{showSkeleton ? "Loading products." : `${filtered.length} ${filtered.length === 1 ? "product" : "products"}`}</Text>
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh products" disabled={refreshing} onPress={onRefresh} style={({ pressed }) => [styles.refreshButton, refreshing && styles.refreshButtonDisabled, pressed && !refreshing && styles.pressed]}>
        <RefreshCw size={16} color={colors.primary} />
      </Pressable>
    </View>
    <View style={styles.tools}><View style={styles.searchWrap}><CatalogueSearch value={search} onChangeText={setSearch} placeholder="Search products" /></View><Pressable accessibilityRole="button" accessibilityLabel="Open filters" onPress={() => setSheetOpen(true)} style={styles.toolButton}><SlidersHorizontal size={18} color={colors.primary} /></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Sort by price ${sortAsc ? "descending" : "ascending"}`} onPress={() => setSortAsc((value) => !value)} style={styles.toolButton}><ArrowUpDown size={18} color={colors.primary} /></Pressable></View>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + 16 }]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}>
      {showSkeleton ? <View style={styles.grid}><ProductSkeleton /><ProductSkeleton /><ProductSkeleton /><ProductSkeleton /></View>
        : productsState.error && productsState.data.length === 0 ? <ErrorState title="Products unavailable" message={productsState.error} />
        : filtered.length === 0 ? <EmptyState title="No products found" message="Try adjusting your search or filters." />
        : <View style={styles.grid}>{filtered.map((product) => <View key={product.id} style={styles.cell}><ProductCard product={product} onPress={() => router.push(`/product/${product.slug}`)} /></View>)}</View>}
      {productsState.error && productsState.data.length > 0 ? <Pressable accessibilityRole="button" onPress={() => { if (!refreshing) { void productsState.refresh({ force: true }) } }} style={styles.retryBar}><Text style={styles.retryText}>Could not refresh. Tap to try again.</Text></Pressable> : null}
    </ScrollView>
    <FilterSheet visible={sheetOpen} value={filters} categories={categoriesState.data} products={productsState.data} onChange={setFilters} onApply={() => setSheetOpen(false)} onClear={() => setFilters({ ...defaultFilters, category: filters.category })} onClose={() => setSheetOpen(false)} />
  </SafeAreaView>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 14 },
  headerLeft: { flexDirection: "row", gap: 10, alignItems: "flex-start", flex: 1 },
  back: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  headerCopy: { flex: 1 },
  eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: "800", letterSpacing: 1.6 }, title: { color: colors.primary, fontSize: 28, fontWeight: "800", marginTop: 6, letterSpacing: -0.4 }, subtitle: { color: colors.muted, fontSize: 13, marginTop: 4 },
  refreshButton: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  refreshButtonDisabled: { opacity: 0.55 },
  pressed: { opacity: 0.85 },
  tools: { flexDirection: "row", gap: 10, paddingHorizontal: 20, paddingBottom: 14, alignItems: "center" }, searchWrap: { flex: 1 }, toolButton: { width: 48, height: 48, borderRadius: radii.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: 20, paddingBottom: 24 }, grid: { flexDirection: "row", flexWrap: "wrap", gap: 14 }, cell: { width: "47.5%" },
  retryBar: { marginTop: 14, padding: 12, borderRadius: radii.md, backgroundColor: "#FFF8F0", borderWidth: 1, borderColor: "#F2E2B8" },
  retryText: { color: "#8A6200", fontSize: 12, fontWeight: "700", textAlign: "center" },
})
